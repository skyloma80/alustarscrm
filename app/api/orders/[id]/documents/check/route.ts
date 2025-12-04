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

    // 3. 获取已上传的文档
    const { data: uploadedFiles, error: filesError } = await supabase
      .from('files')
      .select('id, name, document_type, path, created_at')
      .eq('scope', 'order')
      .eq('ref_id', id)

    if (filesError) {
      console.error('获取已上传文档失败:', filesError)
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
