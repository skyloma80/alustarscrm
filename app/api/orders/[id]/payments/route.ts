import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/orders/[id]/payments - 获取订单的收付款记录
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    // 验证订单是否存在
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, order_number, total_amount, paid_amount, currency')
      .eq('id', id)
      .single()

    if (orderError) {
      return NextResponse.json(
        { error: '订单不存在' },
        { status: 404 }
      )
    }

    // 获取收付款记录
    const { data: payments, error: paymentsError } = await supabase
      .from('order_payments')
      .select('*')
      .eq('order_id', id)
      .order('payment_date', { ascending: false })

    if (paymentsError) {
      console.error('获取收付款记录失败:', paymentsError)
      return NextResponse.json(
        { error: '获取收付款记录失败', details: paymentsError.message },
        { status: 500 }
      )
    }

    // 计算统计数据
    const totalReceived = payments?.reduce((sum, p) => {
      return p.verification_status === 'verified' ? sum + parseFloat(p.amount) : sum
    }, 0) || 0

    const pendingAmount = payments?.reduce((sum, p) => {
      return p.verification_status === 'pending' ? sum + parseFloat(p.amount) : sum
    }, 0) || 0

    const remainingAmount = parseFloat(order.total_amount) - totalReceived

    return NextResponse.json({
      order: {
        id: order.id,
        order_number: order.order_number,
        total_amount: parseFloat(order.total_amount),
        paid_amount: parseFloat(order.paid_amount || 0),
        currency: order.currency || 'USD'
      },
      payments: payments || [],
      statistics: {
        total_amount: parseFloat(order.total_amount),
        total_received: totalReceived,
        pending_amount: pendingAmount,
        remaining_amount: Math.max(0, remainingAmount),
        payment_count: payments?.length || 0,
        verified_count: payments?.filter(p => p.verification_status === 'verified').length || 0,
        pending_count: payments?.filter(p => p.verification_status === 'pending').length || 0,
        rejected_count: payments?.filter(p => p.verification_status === 'rejected').length || 0
      }
    })
  } catch (error) {
    console.error('获取收付款记录失败:', error)
    return NextResponse.json(
      { error: '获取收付款记录失败' },
      { status: 500 }
    )
  }
}

// POST /api/orders/[id]/payments - 创建收付款记录
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const body = await request.json()

    const {
      payment_type,
      amount,
      currency = 'USD',
      payment_date,
      payment_method,
      bank_reference,
      receiving_bank,
      receipt_files,
      notes
    } = body

    // 验证必填字段
    if (!payment_type || !amount || !payment_date) {
      return NextResponse.json(
        { error: '缺少必填字段：payment_type, amount, payment_date' },
        { status: 400 }
      )
    }

    // 验证金额
    if (parseFloat(amount) <= 0) {
      return NextResponse.json(
        { error: '金额必须大于0' },
        { status: 400 }
      )
    }

    // 验证订单是否存在
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, order_number, total_amount')
      .eq('id', id)
      .single()

    if (orderError) {
      return NextResponse.json(
        { error: '订单不存在' },
        { status: 404 }
      )
    }

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()

    // 创建收付款记录
    const { data: payment, error: paymentError } = await supabase
      .from('order_payments')
      .insert({
        order_id: id,
        payment_type,
        amount: parseFloat(amount),
        currency,
        payment_date,
        payment_method,
        bank_reference,
        receiving_bank,
        receipt_files,
        notes,
        verification_status: 'pending',
        created_by: user?.id || null
      })
      .select()
      .single()

    if (paymentError) {
      console.error('创建收付款记录失败:', paymentError)
      return NextResponse.json(
        { error: '创建收付款记录失败', details: paymentError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: '收付款记录已创建',
      payment
    })
  } catch (error) {
    console.error('创建收付款记录失败:', error)
    return NextResponse.json(
      { error: '创建收付款记录失败' },
      { status: 500 }
    )
  }
}
