import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/orders/[id]/generate-pi - 生成形式发票
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    // 获取订单信息
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        customers(id, name, company, email, phone, address, city, country),
        projects(id, name)
      `)
      .eq('id', id)
      .single()

    if (orderError || !order) {
      return NextResponse.json({ error: '订单不存在' }, { status: 404 })
    }

    // 获取订单明细
    const { data: orderItems } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', id)
      .order('sort_order')

    if (!orderItems || orderItems.length === 0) {
      return NextResponse.json({ error: '订单没有产品明细' }, { status: 400 })
    }

    // 生成发票号
    const invoiceNumber = await generateInvoiceNumber(supabase, 'PI')

    // 构建客户信息
    const customerInfo = {
      name: order.customers?.name || order.customer_name,
      company: order.customers?.company,
      email: order.customers?.email,
      phone: order.customers?.phone,
      address: order.customers?.address,
      city: order.customers?.city,
      country: order.customers?.country
    }

    // 构建产品明细
    const items = orderItems.map(item => ({
      product_id: item.product_id,
      product_name: item.product_name,
      sku: item.sku,
      part_number: item.part_number,
      hs_code: item.hs_code,
      quantity: item.quantity,
      unit: item.unit || 'pcs',
      unit_price: item.unit_price,
      total: parseFloat(item.quantity) * parseFloat(item.unit_price),
      origin: 'China'
    }))

    const subtotal = items.reduce((sum, item) => sum + item.total, 0)

    // 创建形式发票
    const { data: { user } } = await supabase.auth.getUser()

    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .insert({
        invoice_type: 'proforma',
        invoice_number: invoiceNumber,
        order_id: id,
        invoice_date: new Date().toISOString().split('T')[0],
        due_date: order.expected_delivery_date,
        customer_info: customerInfo,
        items: items,
        subtotal: subtotal,
        tax_amount: 0,
        total_amount: subtotal,
        currency: order.currency || 'USD',
        payment_terms: order.payment_terms,
        incoterm: order.incoterm,
        delivery_terms: order.delivery_terms,
        status: 'draft',
        created_by: user?.id
      })
      .select()
      .single()

    if (invoiceError) {
      console.error('创建发票失败:', invoiceError)
      return NextResponse.json({ error: invoiceError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, invoice })
  } catch (error) {
    console.error('生成形式发票失败:', error)
    return NextResponse.json({ error: '生成形式发票失败' }, { status: 500 })
  }
}

async function generateInvoiceNumber(supabase: any, prefix: string) {
  const year = new Date().getFullYear()
  const { data } = await supabase
    .from('invoices')
    .select('invoice_number')
    .like('invoice_number', `${prefix}-${year}-%`)
    .order('created_at', { ascending: false })
    .limit(1)

  let nextNumber = 1
  if (data && data.length > 0) {
    const lastNumber = data[0].invoice_number.split('-')[2]
    nextNumber = parseInt(lastNumber) + 1
  }

  return `${prefix}-${year}-${String(nextNumber).padStart(5, '0')}`
}
