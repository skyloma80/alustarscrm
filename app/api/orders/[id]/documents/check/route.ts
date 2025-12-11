import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import type { OrderStatus, DocumentCheckResult } from '@/lib/types/order-management'

// GET /api/orders/[id]/documents/check - 检查订单文档完整性
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    // 从查询参数获取要检查的状态（默认检查当前状态）
    const { searchParams } = new URL(request.url)
    const checkStatus = searchParams.get('status')

    // 1. 获取订单信息
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, order_number, status')
      .eq('id', id)
      .single()

    if (orderError) {
      return NextResponse.json(
        { error: '订单不存在' },
        { status: 404 }
      )
    }

    const targetStatus = (checkStatus || order.status) as OrderStatus

    // 2. 获取该状态的文档要求
    const { data: documentRequirements, error: reqError } = await supabase
      .from('order_document_requirements')
      .select('*')
      .eq('order_status', targetStatus)
      .order('sort_order')

    if (reqError) {
      return NextResponse.json(
        { error: '获取文档要求失败', details: reqError.message },
        { status: 500 }
      )
    }

    if (!documentRequirements || documentRequirements.length === 0) {
      // 该状态没有文档要求
      return NextResponse.json({
        order_status: targetStatus,
        required_documents: [],
        uploaded_documents: [],
        missing_documents: [],
        is_complete: true
      })
    }

    // 3. 从 Storage 获取已上传的文档
    const { data: orderInfo } = await supabase
      .from('orders')
      .select(`
        order_number,
        project_id,
        projects!inner(
          name,
          customer_name
        )
      `)
      .eq('id', id)
      .single()
    
    let uploadedFiles: any[] = []
    
    if (orderInfo && orderInfo.projects) {
      const project = orderInfo.projects as any
      const customerName = project.customer_name || 'Unknown'
      const projectName = project.name
      const orderNumber = orderInfo.order_number
      
      const encodeFileName = (name: string): string => {
        try {
          return btoa(unescape(encodeURIComponent(name)))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '')
        } catch (e) {
          return name
        }
      }
      
      const encodedPath = [customerName, projectName, 'Orders', orderNumber]
        .map(part => encodeFileName(part))
        .join('/')
      
      const listAllFiles = async (path: string): Promise<any[]> => {
        const { data, error } = await supabase.storage
          .from('documents')
          .list(path, { limit: 1000 })
        
        if (error || !data) return []
        
        const files: any[] = []
        for (const item of data) {
          if (item.id) {
            const filePath = path ? `${path}/${item.name}` : item.name
            const pathParts = path.split('/')
            const documentType = pathParts.length > 0 ? pathParts[pathParts.length - 1] : 'other'
            
            files.push({
              id: item.id,
              name: item.name,
              document_type: documentType,
              path: filePath,
              created_at: item.created_at
            })
          } else {
            const subPath = path ? `${path}/${item.name}` : item.name
            const subFiles = await listAllFiles(subPath)
            files.push(...subFiles)
          }
        }
        return files
      }
      
      uploadedFiles = await listAllFiles(encodedPath)
    }

    const uploadedDocTypes = uploadedFiles?.map(f => f.document_type) || []

    // 4. 筛选出必需但未上传的文档
    const requiredDocs = documentRequirements.filter(doc => doc.is_required)
    const missingDocs = requiredDocs.filter(
      doc => !uploadedDocTypes.includes(doc.document_type)
    )

    // 5. 构建检查结果
    const result: DocumentCheckResult = {
      order_status: targetStatus,
      required_documents: requiredDocs,
      uploaded_documents: uploadedDocTypes,
      missing_documents: missingDocs,
      is_complete: missingDocs.length === 0
    }

    // 6. 返回详细的文档清单（包含已上传和未上传）
    const documentList = documentRequirements.map(req => {
      const uploaded = uploadedFiles?.filter(f => f.document_type === req.document_type) || []
      return {
        document_type: req.document_type,
        document_name: req.document_name,
        is_required: req.is_required,
        description: req.description,
        uploaded: uploaded.length > 0,
        uploaded_count: uploaded.length,
        files: uploaded.map(f => ({
          id: f.id,
          file_name: f.name,
          path: f.path,
          uploaded_at: f.created_at
        }))
      }
    })

    return NextResponse.json({
      ...result,
      document_list: documentList,
      summary: {
        total_requirements: documentRequirements.length,
        required_count: requiredDocs.length,
        optional_count: documentRequirements.length - requiredDocs.length,
        uploaded_count: uploadedDocTypes.length,
        missing_required_count: missingDocs.length
      }
    })
  } catch (error) {
    console.error('检查文档完整性失败:', error)
    return NextResponse.json(
      { error: '检查文档完整性失败' },
      { status: 500 }
    )
  }
}
