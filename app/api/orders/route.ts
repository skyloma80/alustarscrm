import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { generateOrderNumber } from "@/lib/utils/number-generator"

/**
 * 创建销售订单
 * POST /api/orders
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const {
      project_id,
      customer_id,
      customer_name,
      quotation_id,
      status = "draft",
      order_date,
      expected_delivery_date,
      incoterm,
      port_of_loading,
      port_of_destination,
      shipping_method,
      payment_term,
      currency = "CNY",
      exchange_rate = 1.0,
      notes,
      items = []
    } = body

    // 验证必填字段
    if (!project_id || !customer_id || !customer_name || !items || items.length === 0) {
      return NextResponse.json(
        { error: "Missing required fields: project_id, customer_id, customer_name, items" },
        { status: 400 }
      )
    }

    // 生成订单号
    const order_number = await generateOrderNumber(supabase)

    // 计算订单总额
    const total_amount = items.reduce(
      (sum: number, item: any) => sum + (item.quantity * item.unit_price),
      0
    )

    // 开始事务：创建订单
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number,
        project_id,
        customer_id,
        customer_name,
        quotation_id,
        status,
        order_date: order_date || new Date().toISOString(),
        expected_delivery_date,
        incoterm,
        port_of_loading,
        port_of_destination,
        shipping_method,
        payment_term,
        currency,
        exchange_rate,
        total_amount,
        paid_amount: 0,
        notes,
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

    // 创建订单明细
    const orderItems = items.map((item: any, index: number) => ({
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
      currency: item.currency || currency,
      subtotal: item.quantity * item.unit_price,
      sort_order: item.sort_order !== undefined ? item.sort_order : index,
      notes: item.notes || null
    }))

    const { data: createdItems, error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)
      .select()

    if (itemsError) {
      console.error("Error creating order items:", itemsError)
      // 回滚：删除已创建的订单
      await supabase.from('orders').delete().eq('id', order.id)
      return NextResponse.json(
        { error: "Failed to create order items", details: itemsError.message },
        { status: 500 }
      )
    }

    console.log(`✅ 成功创建销售订单 ${order_number}，包含 ${createdItems.length} 个产品`)

    // 🎯 自动生成任务（如果订单创建时就是confirmed状态）
    if (status === 'confirmed') {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        fetch(`${baseUrl}/api/tasks/auto-generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trigger_event: 'order_status_to_confirmed',
            ref_type: 'order',
            ref_id: order.id,
            ref_number: order_number,
            context: {
              order_number: order_number,
              customer_name: customer_name,
              order_id: order.id
            }
          })
        }).catch(err => console.error('⚠️ 任务生成失败:', err))
        
        console.log(`✅ 订单 ${order_number} 创建为confirmed状态，已触发任务生成`)
      } catch (taskError) {
        console.error('⚠️ 任务生成失败:', taskError)
        // 不影响订单创建流程
      }
    }

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        order_items: createdItems
      }
    })

  } catch (error: any) {
    console.error("Error in POST /api/orders:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    )
  }
}

/**
 * 获取订单列表
 * GET /api/orders?status=xxx&customer_id=xxx&project_id=xxx&page=1&limit=20
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const customer_id = searchParams.get('customer_id')
    const project_id = searchParams.get('project_id')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = (page - 1) * limit

    // 构建查询
    let query = supabase
      .from('orders')
      .select(`
        *,
        projects:project_id (
          id,
          name,
          project_number
        )
      `, { count: 'exact' })

    // 应用过滤条件
    if (status && status !== 'all') {
      query = query.eq('status', status)
    }
    if (customer_id) {
      query = query.eq('customer_id', customer_id)
    }
    if (project_id) {
      query = query.eq('project_id', project_id)
    }
    if (search) {
      query = query.or(`order_number.ilike.%${search}%,customer_name.ilike.%${search}%`)
    }

    // 排序和分页
    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    const { data: orders, error, count } = await query

    if (error) {
      console.error("Error fetching orders:", error)
      return NextResponse.json(
        { error: "Failed to fetch orders", details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      orders,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    })

  } catch (error: any) {
    console.error("Error in GET /api/orders:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    )
  }
}
