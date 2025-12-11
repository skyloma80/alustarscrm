import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import type { OrderStatus } from '@/lib/types/order-management'

// GET /api/orders/[id]/documents/requirements - 获取订单的文档要求
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    // 从查询参数获取要查询的状态（默认查询所有）
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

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

    // 2. 获取文档要求
    let query = supabase
      .from('order_document_requirements')
      .select('*')
      .order('sort_order')

    if (status) {
      // 查询指定状态的文档要求
      query = query.eq('order_status', status)
    }

    const { data: requirements, error: reqError } = await query

    if (reqError) {
      return NextResponse.json(
        { error: '获取文档要求失败', details: reqError.message },
        { status: 500 }
      )
    }

    // 3. 从 Storage 获取已上传的文档
    // 构建订单文件夹路径：客户名/项目名/Orders/订单号/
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
      
      // Base64 编码路径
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
      
      // 递归列出所有文件
      const listAllFiles = async (path: string): Promise<any[]> => {
        const { data, error } = await supabase.storage
          .from('documents')
          .list(path, { limit: 1000 })
        
        if (error || !data) return []
        
        const files: any[] = []
        for (const item of data) {
          if (item.id) {
            // 是文件
            const filePath = path ? `${path}/${item.name}` : item.name
            // 解析文档类型（从父文件夹名称）
            const pathParts = path.split('/')
            const documentType = pathParts.length > 0 ? pathParts[pathParts.length - 1] : 'other'
            
            files.push({
              id: item.id,
              name: item.name,
              document_type: documentType,
              path: filePath,
              size: item.metadata?.size || 0,
              created_at: item.created_at,
              uploaded_by: null
            })
          } else {
            // 是文件夹，递归
            const subPath = path ? `${path}/${item.name}` : item.name
            const subFiles = await listAllFiles(subPath)
            files.push(...subFiles)
          }
        }
        return files
      }
      
      uploadedFiles = await listAllFiles(encodedPath)
    }

    // 4. 按状态分组文档要求
    const requirementsByStatus: Record<string, any[]> = {}
    
    requirements?.forEach(req => {
      if (!requirementsByStatus[req.order_status]) {
        requirementsByStatus[req.order_status] = []
      }
      
      // 查找该类型的已上传文件
      const uploaded = uploadedFiles?.filter(f => f.document_type === req.document_type) || []
      
      requirementsByStatus[req.order_status].push({
        ...req,
        uploaded: uploaded.length > 0,
        uploaded_count: uploaded.length,
        files: uploaded.map(f => ({
          id: f.id,
          file_name: f.name,
          path: f.path,
          file_size: f.size,
          uploaded_at: f.created_at,
          created_by: f.uploaded_by
        }))
      })
    })

    // 5. 计算每个状态的完成度
    const statusCompletion: Record<string, any> = {}
    
    Object.keys(requirementsByStatus).forEach(status => {
      const docs = requirementsByStatus[status]
      const required = docs.filter(d => d.is_required)
      const requiredUploaded = required.filter(d => d.uploaded)
      
      statusCompletion[status] = {
        total: docs.length,
        required: required.length,
        optional: docs.length - required.length,
        required_uploaded: requiredUploaded.length,
        required_missing: required.length - requiredUploaded.length,
        is_complete: requiredUploaded.length === required.length
      }
    })

    return NextResponse.json({
      order: {
        id: order.id,
        order_number: order.order_number,
        current_status: order.status
      },
      requirements_by_status: requirementsByStatus,
      status_completion: statusCompletion,
      total_uploaded: uploadedFiles?.length || 0
    })
  } catch (error) {
    console.error('获取文档要求失败:', error)
    return NextResponse.json(
      { error: '获取文档要求失败' },
      { status: 500 }
    )
  }
}
