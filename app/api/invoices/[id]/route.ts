import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/invoices/[id] - 获取发票详情
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    const { data: invoice, error } = await supabase
      .from('invoices')
      .select(`
        *,
        orders (
          id,
          order_number,
          customer_id,
          project_id,
          customers (id, name, email, address, contact_person, phone),
          projects (id, name)
        ),
        shipments (
          id,
          shipment_number,
          shipment_date
        )
      `)
      .eq('id', id)
      .single()

    if (error) {
      console.error('获取发票详情失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!invoice) {
      return NextResponse.json({ error: '发票不存在' }, { status: 404 })
    }

    return NextResponse.json({ success: true, invoice })
  } catch (error) {
    console.error('获取发票详情失败:', error)
    return NextResponse.json({ error: '获取发票详情失败' }, { status: 500 })
  }
}

/**
 * PUT /api/invoices/[id] - 更新发票
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const body = await request.json()

    const {
      invoice_date,
      due_date,
      customer_info,
      items,
      subtotal,
      tax_amount,
      total_amount,
      currency,
      payment_terms,
      incoterm,
      delivery_terms,
      notes,
      status
    } = body

    // 验证必填字段
    if (!invoice_date || !customer_info || !items || !total_amount) {
      return NextResponse.json({ error: '缺少必填字段' }, { status: 400 })
    }

    // 更新发票
    const updateData: any = {
      invoice_date,
      due_date,
      customer_info,
      items,
      subtotal: subtotal ? parseFloat(subtotal.toString()) : 0,
      tax_amount: tax_amount ? parseFloat(tax_amount.toString()) : 0,
      total_amount: parseFloat(total_amount.toString()),
      currency: currency || 'USD',
      payment_terms,
      incoterm,
      delivery_terms,
      notes
    }

    if (status) {
      updateData.status = status
    }

    const { data: invoice, error } = await supabase
      .from('invoices')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('更新发票失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      invoice,
      message: '发票更新成功'
    })
  } catch (error) {
    console.error('更新发票失败:', error)
    return NextResponse.json({ error: '更新发票失败' }, { status: 500 })
  }
}

/**
 * DELETE /api/invoices/[id] - 删除发票
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    // 检查发票状态，只能删除草稿状态的发票
    const { data: invoice } = await supabase
      .from('invoices')
      .select('status, invoice_number')
      .eq('id', id)
      .single()

    if (!invoice) {
      return NextResponse.json({ error: '发票不存在' }, { status: 404 })
    }

    if (invoice.status !== 'draft') {
      return NextResponse.json({ error: '只能删除草稿状态的发票' }, { status: 400 })
    }

    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('删除发票失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `发票 ${invoice.invoice_number} 已删除`
    })
  } catch (error) {
    console.error('删除发票失败:', error)
    return NextResponse.json({ error: '删除发票失败' }, { status: 500 })
  }
}
