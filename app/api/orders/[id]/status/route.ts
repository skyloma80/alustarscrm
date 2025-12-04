import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import type { OrderStatus } from '@/lib/types/order-management'
import { ORDER_STATUS_FLOW, getNextStatus, getPreviousStatus } from '@/lib/types/order-management'

// GET /api/orders/[id]/status - 获取订单状态信息
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    // 获取订单当前状态
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, order_number, status')
      .eq('id', id)
      .single()

    if (orderError) {
      return NextResponse.json(
        { error: '订单不存在', details: orderError.message },
        { status: 404 }
      )
    }

    const currentStatus = order.status as OrderStatus
    const nextStatus = getNextStatus(currentStatus)
    const previousStatus = getPreviousStatus(currentStatus)

    return NextResponse.json({
      current_status: currentStatus,
      next_status: nextStatus,
      previous_status: previousStatus,
      status_flow: ORDER_STATUS_FLOW,
      can_advance: nextStatus !== null,
      can_rollback: previousStatus !== null
    })
  } catch (error) {
    console.error('获取订单状态失败:', error)
    return NextResponse.json(
      { error: '获取订单状态失败' },
      { status: 500 }
    )
  }
}

// PUT /api/orders/[id]/status - 更新订单状态
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const body = await request.json()
    const { 
      new_status, 
      force = false, // 是否强制推进（忽略文档检查）
      reason = '' // 强制推进或回退的原因
    } = body

    // 1. 获取当前订单状态
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, order_number, status, project_id')
      .eq('id', id)
      .single()

    if (orderError) {
      return NextResponse.json(
        { error: '订单不存在' },
        { status: 404 }
      )
    }

    const currentStatus = order.status as OrderStatus
    const targetStatus = new_status as OrderStatus

    // 2. 验证状态流转是否合法
    const nextStatus = getNextStatus(currentStatus)
    const previousStatus = getPreviousStatus(currentStatus)

    const isForward = targetStatus === nextStatus
    const isRollback = targetStatus === previousStatus

    if (!isForward && !isRollback) {
      return NextResponse.json(
        { 
          error: '无效的状态流转',
          message: `只能从 ${currentStatus} 推进到 ${nextStatus} 或回退到 ${previousStatus}`
        },
        { status: 400 }
      )
    }

    // 3. 如果是推进状态，检查文档完整性（除非强制推进）
    if (isForward && !force) {
      // 获取当前状态的必需文档
      const { data: requiredDocs, error: docsError } = await supabase
        .from('order_document_requirements')
        .select('document_type, document_name')
        .eq('order_status', currentStatus)
        .eq('is_required', true)

      if (docsError) {
        console.error('获取文档要求失败:', docsError)
      } else if (requiredDocs && requiredDocs.length > 0) {
        // 检查已上传的文档
        const { data: uploadedFiles, error: filesError } = await supabase
          .from('files')
          .select('category')
          .eq('scope', 'order')
          .eq('ref_id', id)

        if (filesError) {
          console.error('获取已上传文档失败:', filesError)
        }

        const uploadedCategories = uploadedFiles?.map(f => f.category) || []
        const missingDocs = requiredDocs.filter(
          doc => !uploadedCategories.includes(doc.document_type)
        )

        if (missingDocs.length > 0) {
          return NextResponse.json(
            {
              error: '文档不齐全',
              message: `推进到下一阶段前，请上传以下必需文档`,
              missing_documents: missingDocs,
              can_force: true // 允许强制推进
            },
            { status: 400 }
          )
        }
      }
    }

    // 4. 更新订单状态
    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update({ 
        status: targetStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json(
        { error: '更新订单状态失败', details: updateError.message },
        { status: 500 }
      )
    }

    // 5. 记录状态变更历史（可选：如果有 order_status_history 表）
    // TODO: 创建状态变更历史记录表

    // 6. 如果是强制推进或回退，记录原因
    if (force || isRollback) {
      console.log(`订单 ${order.order_number} ${isRollback ? '回退' : '强制推进'} 状态：${currentStatus} → ${targetStatus}，原因：${reason}`)
      // TODO: 记录到审计日志
    }

    return NextResponse.json({
      success: true,
      message: `订单状态已更新为 ${targetStatus}`,
      order: updatedOrder,
      previous_status: currentStatus,
      new_status: targetStatus,
      forced: force,
      reason: force || isRollback ? reason : undefined
    })
  } catch (error) {
    console.error('更新订单状态失败:', error)
    return NextResponse.json(
      { error: '更新订单状态失败' },
      { status: 500 }
    )
  }
}
