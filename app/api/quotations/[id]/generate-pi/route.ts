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

    // 验证必填字段
    if (!orderId) {
      return NextResponse.json({ error: '缺少订单 ID' }, { status: 400 })
    }

    // 获取用户信息
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    // 1. 获取报价单信息
    const { data: quotation, error: quotationError } = await supabase
      .from('quotations')
      .select(`
        *,
        customers (name, email, address, contact_person, phone),
        projects (name)
      `)
      .eq('id', quotationId)
      .single()

    if (quotationError || !quotation) {
      return NextResponse.json({ error: '报价单不存在' }, { status: 404 })
    }

    // 2. 获取报价单产品明细
    const { data: quotationItems, error: itemsError } = await supabase
      .from('quotation_items')
      .select('*')
      .eq('quotation_id', quotationId)
      .order('sort_order')

    if (itemsError) {
      return NextResponse.json({ error: '获取报价单明细失败' }, { status: 500 })
    }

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

    // 5. 准备客户信息快照
    const customerInfo = {
      name: quotation.customers?.name || quotation.customer_name,
      email: quotation.customers?.email || '',
      address: quotation.customers?.address || '',
      contact_person: quotation.customers?.contact_person || '',
      phone: quotation.customers?.phone || ''
    }

    // 6. 准备产品明细（转换为 PI 格式）
    const piItems = (quotationItems || []).map((item: any) => ({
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

    // 7. 计算金额
    const subtotal = quotation.subtotal || 0
    const taxAmount = quotation.tax_amount || 0
    const totalAmount = quotation.total_amount || subtotal + taxAmount

    // 8. 创建形式发票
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
        subtotal: parseFloat(subtotal.toString()),
        tax_amount: parseFloat(taxAmount.toString()),
        total_amount: parseFloat(totalAmount.toString()),
        currency: quotation.currency || 'USD',
        payment_terms: paymentTerms || quotation.payment_term || '',
        incoterm: quotation.incoterm || '',
        delivery_terms: `${quotation.port_of_loading || ''} → ${quotation.port_of_destination || ''}`.trim(),
        notes: notes || quotation.notes || '',
        status: 'draft',
        created_by: user.id
      })
      .select()
      .single()

    if (createError) {
      console.error('创建 PI 失败:', createError)
      return NextResponse.json({ error: createError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      invoice,
      message: `成功生成形式发票 ${piNumber}`
    })
  } catch (error) {
    console.error('生成 PI 失败:', error)
    return NextResponse.json({ error: '生成形式发票失败' }, { status: 500 })
  }
}
