import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/orders/[id]/payments/[paymentId] - 更新收付款记录
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { paymentId } = await params
    const body = await request.json()

    const {
      payment_type,
      amount,
      currency,
      payment_date,
      payment_method,
      bank_reference,
      receiving_bank,
      receipt_files,
      notes
    } = body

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

    // 只允许更新待审核的记录
    if (payment.verification_status !== 'pending') {
      return NextResponse.json(
        { error: '只能修改待审核的收付款记录' },
        { status: 400 }
      )
    }

    // 更新记录
    const updateData: any = {
      updated_at: new Date().toISOString()
    }

    if (payment_type) updateData.payment_type = payment_type
    if (amount) updateData.amount = parseFloat(amount)
    if (currency) updateData.currency = currency
    if (payment_date) updateData.payment_date = payment_date
    if (payment_method) updateData.payment_method = payment_method
    if (bank_reference !== undefined) updateData.bank_reference = bank_reference
    if (receiving_bank !== undefined) updateData.receiving_bank = receiving_bank
    if (receipt_files !== undefined) updateData.receipt_files = receipt_files
    if (notes !== undefined) updateData.notes = notes

    const { data: updatedPayment, error: updateError } = await supabase
      .from('order_payments')
      .update(updateData)
      .eq('id', paymentId)
      .select()
      .single()

    if (updateError) {
      console.error('更新收付款记录失败:', updateError)
      return NextResponse.json(
        { error: '更新收付款记录失败', details: updateError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: '收付款记录已更新',
      payment: updatedPayment
    })
  } catch (error) {
    console.error('更新收付款记录失败:', error)
    return NextResponse.json(
      { error: '更新收付款记录失败' },
      { status: 500 }
    )
  }
}

// DELETE /api/orders/[id]/payments/[paymentId] - 删除收付款记录
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { paymentId } = await params

    // 验证收付款记录是否存在
    const { data: payment, error: paymentError } = await supabase
      .from('order_payments')
      .select('verification_status')
      .eq('id', paymentId)
      .single()

    if (paymentError) {
      return NextResponse.json(
        { error: '收付款记录不存在' },
        { status: 404 }
      )
    }

    // 只允许删除待审核的记录
    if (payment.verification_status !== 'pending') {
      return NextResponse.json(
        { error: '只能删除待审核的收付款记录' },
        { status: 400 }
      )
    }

    const { error: deleteError } = await supabase
      .from('order_payments')
      .delete()
      .eq('id', paymentId)

    if (deleteError) {
      console.error('删除收付款记录失败:', deleteError)
      return NextResponse.json(
        { error: '删除收付款记录失败', details: deleteError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: '收付款记录已删除'
    })
  } catch (error) {
    console.error('删除收付款记录失败:', error)
    return NextResponse.json(
      { error: '删除收付款记录失败' },
      { status: 500 }
    )
  }
}
