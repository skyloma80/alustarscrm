import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { generateProformaInvoiceNumber } from '@/lib/utils/number-generator'

/**
 * POST /api/quotations/[id]/generate-pi
 * 从报价单生成形式发票（PI）
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id: quotationId } = await params
    const body = await request.json()
    const { 
      orderId, 
      dueDate, 
      paymentTerms, 
      notes 
    } = body

    console.log('📋 开始生成PI:', {
      quotationId,
      orderId,
      paymentTerms,
      hasNotes: !!notes
    })

    // 验证必填字段
    if (!orderId) {
      console.error('❌ 缺少订单 ID')
      return NextResponse.json({ error: '缺少订单 ID' }, { status: 400 })
    }

    // 获取用户信息
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      console.error('❌ 未授权')
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    console.log('✅ 用户已认证:', user.id)

    // 1. 获取报价单信息
    console.log('🔍 查询报价单:', quotationId)
    
    const { data: quotation, error: quotationError } = await supabase
      .from('quotations')
      .select(`
        *,
        customers (name, email, address, phone),
        projects (name)
      `)
      .eq('id', quotationId)
      .single()

    if (quotationError) {
      console.error('❌ 报价单查询错误:', {
        quotationId,
        errorCode: quotationError.code,
        errorMessage: quotationError.message,
        errorDetails: quotationError.details,
        errorHint: quotationError.hint
      })
    }

    if (!quotation) {
      console.error('❌ 报价单不存在:', {
        quotationId,
        error: quotationError?.message || '未找到报价单'
      })
      return NextResponse.json({ 
        error: '报价单不存在',
        details: quotationError?.message || '未找到指定的报价单'
      }, { status: 404 })
    }

    console.log('✅ 报价单已获取:', quotation.quotation_number)

    // 2. 获取订单信息及明细
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        customers (name, email, address, phone)
      `)
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      console.error('❌ 订单不存在:', { orderId, error: orderError })
      return NextResponse.json({ error: '订单不存在' }, { status: 404 })
    }

    console.log('✅ 订单已获取:', order.order_number)

    // 3. 获取订单产品明细
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId)
      .order('sort_order')

    if (itemsError) {
      console.error('❌ 获取订单明细失败:', itemsError)
      return NextResponse.json({ error: '获取订单明细失败' }, { status: 500 })
    }

    console.log('✅ 订单明细已获取:', orderItems?.length || 0, '条')

    // 4. 获取订单费用分配
    const { data: costAllocations, error: costError } = await supabase
      .from('order_cost_allocations')
      .select('*')
      .eq('order_id', orderId)

    if (costError) {
      console.error('❌ 获取订单费用失败:', costError)
      return NextResponse.json({ error: '获取订单费用失败' }, { status: 500 })
    }

    console.log('✅ 订单费用已获取:', costAllocations?.length || 0, '条')

    // 3. 检查该订单是否已经生成过 PI
    const { data: existingPI } = await supabase
      .from('invoices')
      .select('id, invoice_number, status')
      .eq('order_id', orderId)
      .eq('invoice_type', 'proforma')
      .maybeSingle()

    if (existingPI) {
      return NextResponse.json({
        error: '该订单已生成形式发票',
        existing_invoice: existingPI
      }, { status: 400 })
    }

    // 4. 生成 PI 编号
    const piNumber = await generateProformaInvoiceNumber(supabase)
    console.log('✅ PI编号已生成:', piNumber)

    // 5. 准备客户信息快照
    const customerInfo = {
      name: order.customers?.name || order.customer_name,
      email: order.customers?.email || '',
      address: order.customers?.address || '',
      phone: order.customers?.phone || ''
    }

    console.log('✅ 客户信息已准备:', customerInfo.name)

    // 6. 准备产品明细（转换为 PI 格式）
    const piItems = (orderItems || []).map((item: any) => ({
      product_id: item.product_id,
      product_name: item.product_name,
      product_name_cn: item.product_name_cn,
      description: item.description,
      sku: item.sku,
      part_number: item.part_number,
      quantity: item.quantity,
      unit: item.unit || 'pcs',
      unit_price: item.unit_price,
      subtotal: item.total,
      hs_code: item.hs_code || '',
      origin: item.origin || 'China'
    }))

    console.log('✅ 产品明细已准备:', piItems.length, '条')

    // 7. 汇总附加费用
    const additionalCharges = (costAllocations || []).map((cost: any) => ({
      name: cost.cost_name,
      amount: cost.cost_amount,
      currency: cost.currency || 'USD',
      description: cost.description || ''
    }))

    console.log('✅ 附加费用已准备:', additionalCharges.length, '条')

    // 8. 计算金额
    const subtotal = order.subtotal || 0
    const taxAmount = order.tax_amount || 0
    const additionalTotal = (costAllocations || []).reduce((sum: number, cost: any) => sum + (cost.cost_amount || 0), 0)
    const totalAmount = subtotal + taxAmount + additionalTotal

    console.log('💰 金额计算:', {
      subtotal,
      taxAmount,
      additionalTotal,
      totalAmount
    })

    // 9. 创建形式发票
    console.log('📝 开始创建PI记录...')
    
    const { data: invoice, error: createError } = await supabase
      .from('invoices')
      .insert({
        invoice_type: 'proforma',
        invoice_number: piNumber,
        order_id: orderId,
        invoice_date: new Date().toISOString().split('T')[0],
        due_date: dueDate || null,
        customer_info: customerInfo,
        items: piItems,
        additional_charges: additionalCharges,
        subtotal: parseFloat(subtotal.toString()),
        tax_amount: parseFloat(taxAmount.toString()),
        additional_amount: additionalTotal,
        total_amount: parseFloat(totalAmount.toString()),
        currency: order.currency || 'USD',
        payment_terms: paymentTerms || order.payment_term || '',
        incoterm: order.incoterm || '',
        delivery_terms: `${order.port_of_loading || ''} → ${order.port_of_destination || ''}`.trim(),
        notes: notes || order.notes || '',
        status: 'draft',
        created_by: user.id
      })
      .select()
      .single()

    if (createError) {
      console.error('❌ 创建 PI 失败:', {
        message: createError.message,
        details: createError.details,
        hint: createError.hint
      })
      return NextResponse.json({ error: createError.message }, { status: 500 })
    }

    console.log('✅ PI创建成功:', {
      invoiceId: invoice?.id,
      invoiceNumber: invoice?.invoice_number
    })

    return NextResponse.json({
      success: true,
      invoice,
      message: `成功生成形式发票 ${piNumber}`
    })
  } catch (error: any) {
    console.error('❌ 生成 PI 失败:', {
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
