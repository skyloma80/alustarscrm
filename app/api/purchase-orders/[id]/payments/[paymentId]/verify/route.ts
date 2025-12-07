import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/purchase-orders/[id]/payments/[paymentId]/verify - 审核付款记录
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  try {
    const { id, paymentId } = await params
    const supabase = await createClient()
    const body = await request.json()

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json(
        { error: '未授权' },
        { status: 401 }
      )
    }

    // 验证必填字段
    const { status, rejection_reason } = body
    if (!status || !['verified', 'rejected'].includes(status)) {
      return NextResponse.json(
        { error: '无效的审核状态' },
        { status: 400 }
      )
    }

    // 如果是拒绝，必须提供原因
    if (status === 'rejected' && !rejection_reason) {
      return NextResponse.json(
        { error: '拒绝付款时必须提供原因' },
        { status: 400 }
      )
    }

    // 检查付款记录是否存在
    const { data: payment, error: fetchError } = await supabase
      .from('purchase_order_payments')
      .select('verification_status')
      .eq('id', paymentId)
      .eq('purchase_order_id', id)
      .single()

    if (fetchError || !payment) {
      return NextResponse.json(
        { error: '付款记录不存在' },
        { status: 404 }
      )
    }

    // 只能审核待核实的付款
    if (payment.verification_status !== 'pending') {
      return NextResponse.json(
        { error: '该付款记录已经审核过了' },
        { status: 400 }
      )
    }

    // 准备更新数据
    const updateData: any = {
      verification_status: status,
      verified_by: user.id,
      verified_at: new Date().toISOString()
    }

    if (status === 'rejected') {
      updateData.rejection_reason = rejection_reason
    }

    // 执行更新
    const { data: updatedPayment, error } = await supabase
      .from('purchase_order_payments')
      .update(updateData)
      .eq('id', paymentId)
      .eq('purchase_order_id', id)
      .select(`
        *,
        verified_by_user:verified_by(email)
      `)
      .single()

    if (error) {
      console.error('审核付款记录失败:', error)
      return NextResponse.json(
        { error: '审核付款记录失败', details: error.message },
        { status: 500 }
      )
    }

    // 触发器会自动更新 purchase_orders.paid_amount

    return NextResponse.json({
      success: true,
      payment: updatedPayment,
      message: status === 'verified' ? '付款已核实' : '付款已拒绝'
    })
  } catch (error) {
    console.error('审核付款记录失败:', error)
    return NextResponse.json(
      { error: '审核付款记录失败' },
      { status: 500 }
    )
  }
}
