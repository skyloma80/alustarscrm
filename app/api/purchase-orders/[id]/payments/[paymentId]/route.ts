import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/purchase-orders/[id]/payments/[paymentId] - 更新付款记录
export async function PUT(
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

    // 检查付款记录是否存在
    const { data: existingPayment, error: fetchError } = await supabase
      .from('purchase_order_payments')
      .select('*, purchase_orders(grand_total, paid_amount)')
      .eq('id', paymentId)
      .eq('purchase_order_id', id)
      .single()

    if (fetchError || !existingPayment) {
      return NextResponse.json(
        { error: '付款记录不存在' },
        { status: 404 }
      )
    }

    // 只允许更新待核实的付款记录
    if (existingPayment.verification_status !== 'pending') {
      return NextResponse.json(
        { error: '只能修改待核实的付款记录' },
        { status: 400 }
      )
    }

    // 准备更新数据
    const updateData: any = {}
    
    // 允许更新的字段
    const allowedFields = [
      'payment_type', 'amount', 'currency', 'payment_date',
      'payment_method', 'bank_name', 'account_number',
      'transaction_reference', 'notes', 'receipt_file_id', 'receipt_file_path'
    ]

    allowedFields.forEach(field => {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    })

    // 如果更新了金额，验证不超过订单总额
    if (body.amount !== undefined) {
      const po = (existingPayment as any).purchase_orders
      const currentPaid = po.paid_amount || 0
      const oldAmount = existingPayment.amount
      const newAmount = parseFloat(body.amount)
      
      // 计算新的总付款额（排除当前记录的旧金额）
      const otherPaymentsTotal = currentPaid - (existingPayment.verification_status === 'verified' ? oldAmount : 0)
      const newTotal = otherPaymentsTotal + newAmount
      
      if (newTotal > po.grand_total) {
        return NextResponse.json(
          { 
            error: '付款金额超过订单总额',
            details: `订单总额: ${po.grand_total}, 其他已付款: ${otherPaymentsTotal}, 可付款: ${po.grand_total - otherPaymentsTotal}`
          },
          { status: 400 }
        )
      }

      updateData.amount = newAmount
    }

    // 执行更新
    const { data: payment, error } = await supabase
      .from('purchase_order_payments')
      .update(updateData)
      .eq('id', paymentId)
      .eq('purchase_order_id', id)
      .select()
      .single()

    if (error) {
      console.error('更新付款记录失败:', error)
      return NextResponse.json(
        { error: '更新付款记录失败', details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      payment,
      message: '付款记录更新成功'
    })
  } catch (error) {
    console.error('更新付款记录失败:', error)
    return NextResponse.json(
      { error: '更新付款记录失败' },
      { status: 500 }
    )
  }
}

// DELETE /api/purchase-orders/[id]/payments/[paymentId] - 删除付款记录
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  try {
    const { id, paymentId } = await params
    const supabase = await createClient()

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json(
        { error: '未授权' },
        { status: 401 }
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

    // 只允许删除待核实的付款记录
    if (payment.verification_status !== 'pending') {
      return NextResponse.json(
        { error: '只能删除待核实的付款记录' },
        { status: 400 }
      )
    }

    // 执行删除
    const { error } = await supabase
      .from('purchase_order_payments')
      .delete()
      .eq('id', paymentId)
      .eq('purchase_order_id', id)

    if (error) {
      console.error('删除付款记录失败:', error)
      return NextResponse.json(
        { error: '删除付款记录失败', details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: '付款记录删除成功'
    })
  } catch (error) {
    console.error('删除付款记录失败:', error)
    return NextResponse.json(
      { error: '删除付款记录失败' },
      { status: 500 }
    )
  }
}
