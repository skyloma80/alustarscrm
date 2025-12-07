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

    console.log('📋 开始生成PI，订单ID:', id)

    // 检查是否已经存在PI
    const { data: existingInvoices, error: checkError } = await supabase
      .from('invoices')
      .select('id, invoice_number, status, created_at')
      .eq('order_id', id)
      .eq('invoice_type', 'proforma')
      .order('created_at', { ascending: false })

    if (checkError) {
      console.error('❌ 检查现有PI失败:', checkError)
    }

    if (existingInvoices && existingInvoices.length > 0) {
      const existingPI = existingInvoices[0]
      console.log('⚠️ 订单已有PI:', existingPI.invoice_number)
      return NextResponse.json({
        error: '订单已有形式发票',
        message: `该订单已生成形式发票 ${existingPI.invoice_number}`,
        existing_invoice: existingPI
      }, { status: 409 }) // 409 Conflict
    }

    // 获取订单信息
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        customers(id, name, email, phone, address, city, country),
        projects(id, name)
      `)
      .eq('id', id)
      .single()

    if (orderError || !order) {
      console.error('❌ 订单不存在:', { id, error: orderError?.message })
      return NextResponse.json({ error: '订单不存在' }, { status: 404 })
    }

    console.log('✅ 订单已获取:', order.order_number)

    // 获取订单明细
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', id)
      .order('sort_order')

    if (itemsError) {
      console.error('❌ 获取订单明细失败:', itemsError.message)
      return NextResponse.json({ error: '获取订单明细失败' }, { status: 500 })
    }

    if (!orderItems || orderItems.length === 0) {
      console.error('❌ 订单没有产品明细')
      return NextResponse.json({ error: '订单没有产品明细' }, { status: 400 })
    }

    console.log('✅ 订单明细已获取:', orderItems.length, '条')

    // 生成发票号
    const invoiceNumber = await generateInvoiceNumber(supabase, 'PI')
    console.log('✅ PI编号已生成:', invoiceNumber)

    // 构建客户信息
    const customerInfo = {
      name: order.customers?.name || order.customer_name,
      email: order.customers?.email,
      phone: order.customers?.phone,
      address: order.customers?.address,
      city: order.customers?.city,
      country: order.customers?.country
    }

    console.log('✅ 客户信息已准备:', customerInfo.name)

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
      subtotal: parseFloat(item.quantity) * parseFloat(item.unit_price),
      origin: 'China'
    }))

    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0)

    console.log('✅ 产品明细已准备:', items.length, '条')
    
    // 获取贸易条款费用（从成本分配表汇总）
    const { data: costAllocations } = await supabase
      .from('order_cost_allocations')
      .select('*')
      .eq('order_id', id)
    
    const additionalCharges: any[] = []
    let totalAdditionalCharges = 0
    
    if (costAllocations && costAllocations.length > 0) {
      // 汇总各项费用（使用英文，PI是给国外客户看的）
      const fees = {
        'Domestic Transport': 0,
        'Export Customs Clearance': 0,
        'Port Charges': 0,
        'Inspection': 0,
        'International Freight': 0,
        'Insurance': 0,
        'Import Duty': 0,
        'Destination Customs Clearance': 0,
        'Destination Transport': 0
      }
      
      costAllocations.forEach(cost => {
        fees['Domestic Transport'] += cost.domestic_transport_allocated || 0
        fees['Export Customs Clearance'] += cost.customs_clearance_allocated || 0
        fees['Port Charges'] += cost.port_charges_allocated || 0
        fees['Inspection'] += cost.inspection_allocated || 0
        fees['International Freight'] += cost.international_freight_allocated || 0
        fees['Insurance'] += cost.insurance_allocated || 0
        fees['Import Duty'] += cost.import_duty_allocated || 0
        fees['Destination Customs Clearance'] += cost.destination_clearance_allocated || 0
        fees['Destination Transport'] += cost.destination_transport_allocated || 0
      })
      
      // 只添加有值的费用项
      Object.entries(fees).forEach(([name, amount]) => {
        if (amount > 0) {
          additionalCharges.push({ name, amount })
          totalAdditionalCharges += amount
        }
      })
      
      console.log('✅ 贸易条款费用已汇总:', additionalCharges.length, '项，总计:', totalAdditionalCharges)
    }
    
    const totalAmount = subtotal + totalAdditionalCharges

    console.log('💰 金额计算:', { subtotal, totalAdditionalCharges, totalAmount, currency: order.currency || 'USD' })

    // 创建形式发票
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      console.error('❌ 用户未认证')
      return NextResponse.json({ error: '用户未认证' }, { status: 401 })
    }

    console.log('📝 开始创建PI记录...')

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
        additional_charges: additionalCharges.length > 0 ? additionalCharges : null,
        total_amount: totalAmount,
        currency: order.currency || 'USD',
        payment_terms: order.payment_term,
        incoterm: order.incoterm,
        delivery_terms: order.delivery_terms,
        status: 'draft',
        created_by: user.id
      })
      .select()
      .single()

    if (invoiceError) {
      console.error('❌ 创建PI失败:', {
        message: invoiceError.message,
        details: invoiceError.details,
        hint: invoiceError.hint
      })
      return NextResponse.json({ error: invoiceError.message }, { status: 500 })
    }

    console.log('✅ PI创建成功:', {
      invoiceId: invoice?.id,
      invoiceNumber: invoice?.invoice_number
    })

    return NextResponse.json({ 
      success: true, 
      invoice,
      message: `成功生成形式发票 ${invoiceNumber}`
    })
  } catch (error: any) {
    console.error('❌ 生成形式发票失败:', {
      message: error?.message,
      error: error,
      stack: error?.stack
    })
    return NextResponse.json({ 
      error: error?.message || '生成形式发票失败',
      details: error?.toString()
    }, { status: 500 })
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
