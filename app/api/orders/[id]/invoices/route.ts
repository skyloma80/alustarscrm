import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/orders/[id]/invoices - 获取订单的发票
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // proforma | commercial

    let query = supabase
      .from('invoices')
      .select('*')
      .eq('order_id', id)
      .order('invoice_date', { ascending: false })

    if (type) {
      query = query.eq('invoice_type', type)
    }

    const { data: invoices, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ invoices: invoices || [] })
  } catch (error) {
    console.error('获取发票失败:', error)
    return NextResponse.json({ error: '获取发票失败' }, { status: 500 })
  }
}

// POST /api/orders/[id]/invoices - 创建发票
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const body = await request.json()

    const {
      invoice_type,
      invoice_number,
      invoice_date,
      due_date,
      customer_info,
      items,
      subtotal,
      tax_amount = 0,
      total_amount,
      currency,
      payment_terms,
      incoterm,
      delivery_terms,
      shipment_id,
      notes
    } = body

    // 验证必填字段
    if (!invoice_type || !invoice_number || !invoice_date || !customer_info || !items || !total_amount) {
      return NextResponse.json({ error: '缺少必填字段' }, { status: 400 })
    }

    // 验证发票类型
    if (!['proforma', 'commercial'].includes(invoice_type)) {
      return NextResponse.json({ error: '无效的发票类型' }, { status: 400 })
    }

    const { data: { user } } = await supabase.auth.getUser()

    const { data: invoice, error } = await supabase
      .from('invoices')
      .insert({
        invoice_type,
        invoice_number,
        order_id: id,
        invoice_date,
        due_date,
        customer_info,
        items,
        subtotal: parseFloat(subtotal),
        tax_amount: parseFloat(tax_amount),
        total_amount: parseFloat(total_amount),
        currency: currency || 'USD',
        payment_terms,
        incoterm,
        delivery_terms,
        shipment_id,
        notes,
        status: 'draft',
        created_by: user?.id
      })
      .select()
      .single()

    if (error) {
      console.error('创建发票失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, invoice })
  } catch (error) {
    console.error('创建发票失败:', error)
    return NextResponse.json({ error: '创建发票失败' }, { status: 500 })
  }
}
