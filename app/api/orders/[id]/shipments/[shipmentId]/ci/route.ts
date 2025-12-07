import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/orders/[id]/shipments/[shipmentId]/ci - 生成商业发票（CI）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; shipmentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { id: orderId, shipmentId } = await params

    // 获取订单信息
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        customers (*),
        projects (*)
      `)
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json({ error: '订单不存在' }, { status: 404 })
    }

    // 获取发货批次信息
    const { data: shipment, error: shipmentError } = await supabase
      .from('shipments')
      .select('*')
      .eq('id', shipmentId)
      .single()

    if (shipmentError || !shipment) {
      return NextResponse.json({ error: '发货批次不存在' }, { status: 404 })
    }

    // 检查是否已有商业发票
    const { data: existingCI } = await supabase
      .from('invoices')
      .select('id, invoice_number')
      .eq('shipment_id', shipmentId)
      .eq('invoice_type', 'commercial')
      .maybeSingle()

    if (existingCI) {
      return NextResponse.json({ 
        error: '该批次已有商业发票',
        existing_invoice: existingCI
      }, { status: 409 })
    }

    // 生成CI编号
    const year = new Date().getFullYear()
    const { data: latestCI } = await supabase
      .from('invoices')
      .select('invoice_number')
      .eq('invoice_type', 'commercial')
      .like('invoice_number', `CI-${year}-%`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    let nextNumber = 1
    if (latestCI && latestCI.invoice_number) {
      const match = latestCI.invoice_number.match(/CI-\d{4}-(\d+)/)
      if (match) {
        nextNumber = parseInt(match[1]) + 1
      }
    }

    const ciNumber = `CI-${year}-${String(nextNumber).padStart(5, '0')}`

    // 准备客户信息（快照）
    const customerInfo = {
      name: order.customers?.company_name || '',
      address: order.customers?.address || '',
      contact: order.customers?.contact_person || '',
      phone: order.customers?.phone || '',
      email: order.customers?.email || ''
    }

    // 准备产品明细（从批次的items）
    const items = shipment.items.map((item: any) => ({
      product_id: item.product_id,
      name: item.product_name,
      name_cn: item.product_name_cn,
      hs_code: item.hs_code || '',
      quantity: item.quantity,
      unit: item.unit,
      unit_price: 0, // 需要从订单明细中获取
      total: 0,
      origin: 'China', // 默认中国
      sku: item.sku,
      part_number: item.part_number
    }))

    // 从订单明细中获取价格
    const { data: orderItems } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId)

    if (orderItems) {
      items.forEach((item: any) => {
        const orderItem = orderItems.find((oi: any) => 
          oi.product_id === item.product_id || oi.sku === item.sku
        )
        if (orderItem) {
          item.unit_price = orderItem.unit_price
          item.total = item.quantity * item.unit_price
        }
      })
    }

    const subtotal = items.reduce((sum: number, item: any) => sum + item.total, 0)
    const tax_amount = 0 // 商业发票一般不含税
    const total_amount = subtotal + tax_amount

    const { data: { user } } = await supabase.auth.getUser()

    // 创建商业发票
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .insert({
        invoice_type: 'commercial',
        invoice_number: ciNumber,
        order_id: orderId,
        shipment_id: shipmentId,
        invoice_date: new Date().toISOString().split('T')[0],
        customer_info: customerInfo,
        items,
        subtotal,
        tax_amount,
        total_amount,
        currency: order.currency || 'USD',
        payment_terms: order.payment_term,
        incoterm: order.incoterm,
        status: 'draft',
        created_by: user?.id
      })
      .select()
      .single()

    if (invoiceError) {
      return NextResponse.json({ error: invoiceError.message }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true,
      invoice,
      message: `商业发票 ${ciNumber} 已生成`
    })
  } catch (error) {
    console.error('生成商业发票失败:', error)
    return NextResponse.json({ error: '生成失败' }, { status: 500 })
  }
}
