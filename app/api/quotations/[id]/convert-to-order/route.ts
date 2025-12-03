import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { generateOrderNumber } from "@/lib/utils/number-generator"

/**
 * 将报价单转换为销售订单
 * POST /api/quotations/[id]/convert-to-order
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: quotation_id } = await params
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // 查询报价单详情
    const { data: quotation, error: quotationError } = await supabase
      .from('quotations')
      .select(`
        *,
        projects:project_id (
          id,
          name,
          customer_id
        ),
        customers:customer_id (
          id,
          name
        )
      `)
      .eq('id', quotation_id)
      .single()

    if (quotationError || !quotation) {
      console.error("Error fetching quotation:", quotationError)
      return NextResponse.json(
        { error: "Quotation not found", details: quotationError?.message },
        { status: 404 }
      )
    }

    // 查询报价单明细
    const { data: quotationItems, error: itemsError } = await supabase
      .from('quotation_items')
      .select('*')
      .eq('quotation_id', quotation_id)
      .order('sort_order', { ascending: true })

    if (itemsError) {
      console.error("Error fetching quotation items:", itemsError)
      return NextResponse.json(
        { error: "Failed to fetch quotation items", details: itemsError.message },
        { status: 500 }
      )
    }

    if (!quotationItems || quotationItems.length === 0) {
      return NextResponse.json(
        { error: "Quotation has no items" },
        { status: 400 }
      )
    }

    // 生成订单号
    const order_number = await generateOrderNumber(supabase)

    // 计算订单总额
    const total_amount = quotationItems.reduce(
      (sum, item) => sum + (item.quantity * item.unit_price),
      0
    )

    // 创建订单
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number,
        project_id: quotation.project_id,
        customer_id: quotation.customer_id,
        customer_name: (quotation.customers as any)?.name || quotation.customer_id,
        quotation_id: quotation.id,
        status: 'draft',
        order_date: new Date().toISOString(),
        expected_delivery_date: quotation.delivery_date || null,
        incoterm: quotation.incoterm || 'FOB',
        port_of_loading: quotation.port_of_loading || null,
        port_of_destination: quotation.port_of_destination || null,
        shipping_method: quotation.shipping_method || null,
        payment_term: quotation.payment_terms || 'T/T',
        currency: quotation.currency || 'CNY',
        exchange_rate: quotation.exchange_rate || 1.0,
        total_amount,
        paid_amount: 0,
        notes: `从报价单 ${quotation.quotation_number} 转换`,
        created_by: user.id
      })
      .select()
      .single()

    if (orderError) {
      console.error("Error creating order:", orderError)
      return NextResponse.json(
        { error: "Failed to create order", details: orderError.message },
        { status: 500 }
      )
    }

    // 创建订单明细（从报价单明细复制）
    const orderItems = quotationItems.map((item, index) => ({
      order_id: order.id,
      product_id: item.product_id || null,
      product_name: item.product_name,
      product_name_cn: item.product_name_cn || null,
      description: item.description || null,
      sku: item.sku || null,
      part_number: item.part_number || null,
      quantity: item.quantity,
      unit: item.unit || 'pcs',
      unit_price: item.unit_price,
      currency: item.currency || quotation.currency || 'CNY',
      subtotal: item.quantity * item.unit_price,
      sort_order: item.sort_order !== undefined ? item.sort_order : index,
      notes: item.notes || null
    }))

    const { data: createdItems, error: createItemsError } = await supabase
      .from('order_items')
      .insert(orderItems)
      .select()

    if (createItemsError) {
      console.error("Error creating order items:", createItemsError)
      // 回滚：删除已创建的订单
      await supabase.from('orders').delete().eq('id', order.id)
      return NextResponse.json(
        { error: "Failed to create order items", details: createItemsError.message },
        { status: 500 }
      )
    }

    console.log(`✅ 成功从报价单 ${quotation.quotation_number} 转换为订单 ${order_number}`)

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        order_items: createdItems
      },
      message: `Successfully converted quotation ${quotation.quotation_number} to order ${order_number}`
    })

  } catch (error: any) {
    console.error("Error in POST /api/quotations/[id]/convert-to-order:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    )
  }
}
