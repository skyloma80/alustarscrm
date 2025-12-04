import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/orders/[id]/payments/[paymentId]/verify - 审核收付款记录
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { paymentId } = await params
    const body = await request.json()

    const { action, reason } = body // action: 'approve' | 'reject'

    if (!action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: '无效的操作：action 必须是 approve 或 reject' },
        { status: 400 }
      )
    }

    if (action === 'reject' && !reason) {
      return NextResponse.json(
        { error: '拒绝时必须填写原因' },
        { status: 400 }
      )
    }

    // 验证收付款记录是否存在
    const { data: payment, error: paymentError } = await supabase
      .from('order_payments')
      .select('*')
      .eq('id', paymentId)
      .single()

    if (paymentError) {
      return NextResponse.json(
        { error: '收付款记录不存在' },
        { status: 404 }
      )
    }

    // 只能审核待审核的记录
    if (payment.verification_status !== 'pending') {
      return NextResponse.json(
        { error: `该记录已经${payment.verification_status === 'verified' ? '通过审核' : '被拒绝'}` },
        { status: 400 }
      )
    }

    // 通过审核时必须有收款凭证
    if (action === 'approve') {
      if (!payment.receipt_files || payment.receipt_files.length === 0) {
        return NextResponse.json(
          { error: '通过审核前必须上传收款凭证' },
          { status: 400 }
        )
      }
    }

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      )
    }

    // 更新审核状态
    const updateData: any = {
      verification_status: action === 'approve' ? 'verified' : 'rejected',
      verified_by: user.id,
      verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    if (action === 'reject' && reason) {
      updateData.notes = payment.notes 
        ? `${payment.notes}\n\n【拒绝原因】${reason}`
        : `【拒绝原因】${reason}`
    }

    const { data: updatedPayment, error: updateError } = await supabase
      .from('order_payments')
      .update(updateData)
      .eq('id', paymentId)
      .select()
      .single()

    if (updateError) {
      console.error('更新审核状态失败:', updateError)
      return NextResponse.json(
        { error: '更新审核状态失败', details: updateError.message },
        { status: 500 }
      )
    }

    // 如果是通过审核，触发器会自动更新订单的 paid_amount
    // 如果需要手动更新，可以在这里添加代码

    return NextResponse.json({
      success: true,
      message: action === 'approve' ? '收付款已通过审核' : '收付款已拒绝',
      payment: updatedPayment
    })
  } catch (error) {
    console.error('审核收付款记录失败:', error)
    return NextResponse.json(
      { error: '审核收付款记录失败' },
      { status: 500 }
    )
  }
}
