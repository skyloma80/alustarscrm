import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/purchase-orders/[id]/payments - 获取采购订单的付款记录
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    // 获取付款记录，按日期倒序
    const { data: payments, error } = await supabase
      .from('purchase_order_payments')
      .select(`
        *,
        verified_by_user:verified_by(email)
      `)
      .eq('purchase_order_id', id)
      .order('payment_date', { ascending: false })

    if (error) {
      console.error('获取付款记录失败:', error)
      return NextResponse.json(
        { error: '获取付款记录失败', details: error.message },
        { status: 500 }
      )
    }

    // 同时获取采购订单信息（用于显示总额和已付款）
    const { data: po, error: poError } = await supabase
      .from('purchase_orders')
      .select('grand_total, paid_amount, currency')
      .eq('id', id)
      .single()

    if (poError) {
      console.error('获取采购订单信息失败:', poError)
    }

    return NextResponse.json({
      payments: payments || [],
      summary: po ? {
        total_amount: po.grand_total,
        paid_amount: po.paid_amount || 0,
        remaining_amount: (po.grand_total || 0) - (po.paid_amount || 0),
        currency: po.currency || 'CNY',
        payment_progress: po.grand_total > 0 
          ? Math.round((po.paid_amount || 0) / po.grand_total * 100) 
          : 0
      } : null
    })
  } catch (error) {
    console.error('获取付款记录失败:', error)
    return NextResponse.json(
      { error: '获取付款记录失败' },
      { status: 500 }
    )
  }
}

// POST /api/purchase-orders/[id]/payments - 创建付款记录
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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
    const { payment_type, amount, payment_date, currency = 'CNY' } = body
    if (!payment_type || !amount || !payment_date) {
      return NextResponse.json(
        { error: '缺少必填字段' },
        { status: 400 }
      )
    }

    // 验证付款金额
    if (amount <= 0) {
      return NextResponse.json(
        { error: '付款金额必须大于0' },
        { status: 400 }
      )
    }

    // 验证采购订单是否存在
    const { data: po, error: poError } = await supabase
      .from('purchase_orders')
      .select('id, grand_total, paid_amount, currency')
      .eq('id', id)
      .single()

    if (poError || !po) {
      return NextResponse.json(
        { error: '采购订单不存在' },
        { status: 404 }
      )
    }

    // 检查付款是否超过订单总额
    const currentPaid = po.paid_amount || 0
    const newTotal = currentPaid + parseFloat(amount)
    if (newTotal > po.grand_total) {
      return NextResponse.json(
        { 
          error: '付款金额超过订单总额',
          details: `订单总额: ${po.grand_total}, 已付款: ${currentPaid}, 待付款: ${po.grand_total - currentPaid}`
        },
        { status: 400 }
      )
    }

    // 创建付款记录
    const paymentData = {
      purchase_order_id: id,
      payment_type,
      amount: parseFloat(amount),
      currency,
      payment_date,
      payment_method: body.payment_method || null,
      bank_name: body.bank_name || null,
      account_number: body.account_number || null,
      transaction_reference: body.transaction_reference || null,
      receipt_file_id: body.receipt_file_id || null,
      receipt_file_path: body.receipt_file_path || null,
      notes: body.notes || null,
      verification_status: 'pending', // 默认待核实
      created_by: user.id
    }

    const { data: payment, error } = await supabase
      .from('purchase_order_payments')
      .insert([paymentData])
      .select()
      .single()

    if (error) {
      console.error('创建付款记录失败:', error)
      return NextResponse.json(
        { error: '创建付款记录失败', details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      payment,
      message: '付款记录创建成功'
    })
  } catch (error) {
    console.error('创建付款记录失败:', error)
    return NextResponse.json(
      { error: '创建付款记录失败' },
      { status: 500 }
    )
  }
}
