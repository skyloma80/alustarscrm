import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { generateProformaInvoiceNumber } from '@/lib/utils/number-generator'

/**
 * GET /api/invoices - 获取所有发票（支持筛选和分页）
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { searchParams } = new URL(request.url)
    
    const type = searchParams.get('type') // proforma | commercial
    const status = searchParams.get('status')
    const customerId = searchParams.get('customer_id')
    const orderId = searchParams.get('order_id')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = (page - 1) * limit

    // 构建查询
    let query = supabase
      .from('invoices')
      .select(`
        *,
        orders (
          id,
          order_number,
          customer_id,
          customers (name)
        )
      `, { count: 'exact' })
      .order('invoice_date', { ascending: false })
      .range(offset, offset + limit - 1)

    if (type) query = query.eq('invoice_type', type)
    if (status) query = query.eq('status', status)
    if (orderId) query = query.eq('order_id', orderId)
    if (customerId) {
      query = query.in('order_id', 
        supabase
          .from('orders')
          .select('id')
          .eq('customer_id', customerId)
      )
    }
    if (search) {
      query = query.or(`invoice_number.ilike.%${search}%,notes.ilike.%${search}%`)
    }

    const { data: invoices, error, count } = await query

    if (error) {
      console.error('获取发票列表失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      invoices: invoices || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    })
  } catch (error) {
    console.error('获取发票列表失败:', error)
    return NextResponse.json({ error: '获取发票列表失败' }, { status: 500 })
  }
}

/**
 * POST /api/invoices - 直接创建发票（PI 或 CI）
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const body = await request.json()

    const {
      invoice_type,
      order_id,
      invoice_date,
      due_date,
      customer_info,
      items,
      subtotal,
      tax_amount = 0,
      total_amount,
      currency = 'USD',
      payment_terms,
      incoterm,
      delivery_terms,
      shipment_id,
      notes
    } = body

    // 验证必填字段
    if (!invoice_type || !order_id || !invoice_date || !customer_info || !items || !total_amount) {
      return NextResponse.json({ error: '缺少必填字段' }, { status: 400 })
    }

    // 验证发票类型
    if (!['proforma', 'commercial'].includes(invoice_type)) {
      return NextResponse.json({ error: '无效的发票类型' }, { status: 400 })
    }

    // 验证商业发票必须关联发货批次
    if (invoice_type === 'commercial' && !shipment_id) {
      return NextResponse.json({ error: '商业发票必须关联发货批次' }, { status: 400 })
    }

    // 获取用户信息
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    // 生成发票号
    let invoiceNumber: string
    if (invoice_type === 'proforma') {
      invoiceNumber = await generateProformaInvoiceNumber(supabase)
    } else {
      // 商业发票号格式：CI-YYYY-XXXXX
      const currentYear = new Date().getFullYear()
      const prefix = `CI-${currentYear}-`
      const { data: lastCI } = await supabase
        .from('invoices')
        .select('invoice_number')
        .eq('invoice_type', 'commercial')
        .like('invoice_number', `${prefix}%`)
        .order('invoice_number', { ascending: false })
        .limit(1)
        .maybeSingle()
      
      let sequence = 1
      if (lastCI?.invoice_number) {
        const match = lastCI.invoice_number.match(/CI-\d{4}-(\d+)/)
        if (match) sequence = parseInt(match[1]) + 1
      }
      invoiceNumber = `${prefix}${sequence.toString().padStart(5, '0')}`
    }

    // 创建发票
    const { data: invoice, error: createError } = await supabase
      .from('invoices')
      .insert({
        invoice_type,
        invoice_number: invoiceNumber,
        order_id,
        invoice_date,
        due_date,
        customer_info,
        items,
        subtotal: parseFloat(subtotal.toString()),
        tax_amount: parseFloat(tax_amount.toString()),
        total_amount: parseFloat(total_amount.toString()),
        currency,
        payment_terms,
        incoterm,
        delivery_terms,
        shipment_id,
        notes,
        status: 'draft',
        created_by: user.id
      })
      .select()
      .single()

    if (createError) {
      console.error('创建发票失败:', createError)
      return NextResponse.json({ error: createError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      invoice,
      message: `成功创建${invoice_type === 'proforma' ? '形式发票' : '商业发票'} ${invoiceNumber}`
    })
  } catch (error) {
    console.error('创建发票失败:', error)
    return NextResponse.json({ error: '创建发票失败' }, { status: 500 })
  }
}
