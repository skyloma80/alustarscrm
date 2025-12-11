import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

/**
 * 获取订单详情
 * GET /api/orders/[id]
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // 查询订单基本信息（包含客户信息）
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        projects:project_id (
          id,
          name,
          project_number,
          customer_id,
          customers (
            id,
            name,
            short_name
          )
        ),
        quotations:quotation_id (
          id,
          quotation_number
        )
      `)
      .eq('id', id)
      .single()

    if (orderError) {
      console.error("Error fetching order:", orderError)
      return NextResponse.json(
        { error: "Order not found", details: orderError.message },
        { status: 404 }
      )
    }

    // 查询订单明细
    const { data: items, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', id)
      .order('sort_order', { ascending: true })

    if (itemsError) {
      console.error("Error fetching order items:", itemsError)
      return NextResponse.json(
        { error: "Failed to fetch order items", details: itemsError.message },
        { status: 500 }
      )
    }

    // 处理项目和客户信息，统一使用 short_name
    const processedOrder = {
      ...order,
      order_items: items || [],
      projects: order.projects ? {
        ...order.projects,
        // 优先使用 short_name，确保目录名称统一
        customer_name: (order.projects as any).customers?.short_name || 
                      (order.projects as any).customers?.name
      } : null
    }

    return NextResponse.json({
      success: true,
      order: processedOrder
    })

  } catch (error: any) {
    console.error("Error in GET /api/orders/[id]:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    )
  }
}

/**
 * 更新订单
 * PUT /api/orders/[id]
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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
      status,
      expected_delivery_date,
      actual_delivery_date,
      incoterm,
      port_of_loading,
      port_of_destination,
      shipping_method,
      payment_term,
      currency,
      exchange_rate,
      paid_amount,
      notes,
      items
    } = body

    // 计算总额
    let total_amount = undefined
    if (items && items.length > 0) {
      total_amount = items.reduce(
        (sum: number, item: any) => sum + (item.quantity * item.unit_price),
        0
      )
    }

    // 更新订单基本信息
    const updateData: any = {}
    if (status !== undefined) updateData.status = status
    if (expected_delivery_date !== undefined) updateData.expected_delivery_date = expected_delivery_date
    if (actual_delivery_date !== undefined) updateData.actual_delivery_date = actual_delivery_date
    if (incoterm !== undefined) updateData.incoterm = incoterm
    if (port_of_loading !== undefined) updateData.port_of_loading = port_of_loading
    if (port_of_destination !== undefined) updateData.port_of_destination = port_of_destination
    if (shipping_method !== undefined) updateData.shipping_method = shipping_method
    if (payment_term !== undefined) updateData.payment_term = payment_term
    if (currency !== undefined) updateData.currency = currency
    if (exchange_rate !== undefined) updateData.exchange_rate = exchange_rate
    if (paid_amount !== undefined) updateData.paid_amount = paid_amount
    if (notes !== undefined) updateData.notes = notes
    if (total_amount !== undefined) updateData.total_amount = total_amount

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (orderError) {
      console.error("Error updating order:", orderError)
      return NextResponse.json(
        { error: "Failed to update order", details: orderError.message },
        { status: 500 }
      )
    }

    // 如果提供了 items，更新订单明细
    let updatedItems = null
    if (items && items.length > 0) {
      // 删除旧的明细
      await supabase.from('order_items').delete().eq('order_id', id)

      // 插入新的明细
      const orderItems = items.map((item: any, index: number) => ({
        order_id: id,
        product_id: item.product_id || null,
        product_name: item.product_name,
        product_name_cn: item.product_name_cn || null,
        description: item.description || null,
        sku: item.sku || null,
        part_number: item.part_number || null,
        quantity: item.quantity,
        unit: item.unit || 'pcs',
        unit_price: item.unit_price,
        currency: item.currency || currency || 'CNY',
        subtotal: item.quantity * item.unit_price,
        sort_order: item.sort_order !== undefined ? item.sort_order : index,
        notes: item.notes || null
      }))

      const { data: newItems, error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)
        .select()

      if (itemsError) {
        console.error("Error updating order items:", itemsError)
        return NextResponse.json(
          { error: "Failed to update order items", details: itemsError.message },
          { status: 500 }
        )
      }

      updatedItems = newItems
    }

    console.log(`✅ 成功更新订单 ${order.order_number}`)

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        order_items: updatedItems
      }
    })

  } catch (error: any) {
    console.error("Error in PUT /api/orders/[id]:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    )
  }
}

/**
 * 删除订单
 * DELETE /api/orders/[id]
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // 删除订单（订单明细会通过 CASCADE 自动删除）
    const { error: deleteError } = await supabase
      .from('orders')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error("Error deleting order:", deleteError)
      return NextResponse.json(
        { error: "Failed to delete order", details: deleteError.message },
        { status: 500 }
      )
    }

    console.log(`✅ 成功删除订单 ${id}`)

    return NextResponse.json({
      success: true,
      message: "Order deleted successfully"
    })

  } catch (error: any) {
    console.error("Error in DELETE /api/orders/[id]:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    )
  }
}
