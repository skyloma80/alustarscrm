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

    // 检查报价单是否已经转换为订单（通过 orders 表的 quotation_id 查询）
    const { data: existingOrders } = await supabase
      .from('orders')
      .select('id, order_number, created_at, status')
      .eq('quotation_id', quotation_id)
      .order('created_at', { ascending: false })

    if (existingOrders && existingOrders.length > 0) {
      const latestOrder = existingOrders[0]
      console.warn(`报价单 ${quotation.quotation_number} 已转换为订单，共 ${existingOrders.length} 个订单`)
      
      return NextResponse.json(
        { 
          error: "Quotation already converted to order",
          message: `报价单 ${quotation.quotation_number} 已转换为订单 ${latestOrder.order_number}`,
          existing_order: latestOrder,
          all_orders: existingOrders,
          suggestion: "如需查看订单，请点击下方链接"
        },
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

    // 创建订单（包含费用明细）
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
        cost_breakdown: quotation.cost_breakdown || {},
        total_weight: quotation.total_weight || null,
        total_volume: quotation.total_volume || null,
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

    // 创建订单明细（从报价单明细复制，包含报关字段）
    const orderItems = quotationItems.map((item, index) => ({
      order_id: order.id,
      product_id: item.product_id || null,
      product_name: item.product_name,
      product_name_cn: item.product_name_cn || null,
      product_name_en: item.product_name_en || item.product_name || null,  // 报关：英文名称
      description: item.description || null,
      sku: item.sku || null,
      part_number: item.part_number || null,
      hs_code: item.hs_code || null,                    // 报关：HS编码
      specifications: item.specifications || null,       // 报关：规格型号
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

    // 更新报价单状态为 converted
    const { error: updateQuotationError } = await supabase
      .from('quotations')
      .update({ status: 'converted' })
      .eq('id', quotation_id)

    if (updateQuotationError) {
      console.warn('警告：更新报价单状态失败，但订单已创建', updateQuotationError)
    } else {
      console.log(`✅ 报价单状态已更新为 converted`)
    }

    // 查询并复制成本明细到订单
    const { data: quotationCostAllocations, error: costAllocError } = await supabase
      .from('quotation_cost_allocations')
      .select('*')
      .eq('quotation_id', quotation_id)

    if (costAllocError) {
      console.warn('警告：查询报价单成本明细失败', costAllocError)
    } else if (quotationCostAllocations && quotationCostAllocations.length > 0) {
      // 创建订单成本明细映射（从报价单明细ID到订单明细ID）
      const itemIdMap = new Map()
      quotationItems.forEach((qItem, index) => {
        if (createdItems && createdItems[index]) {
          itemIdMap.set(qItem.id, createdItems[index].id)
        }
      })

      // 准备订单成本明细数据
      const orderCostAllocations = quotationCostAllocations.map(cost => ({
        order_id: order.id,
        quotation_id: quotation_id,
        order_item_id: itemIdMap.get(cost.quotation_item_id) || null,
        product_id: cost.product_id,
        product_name: cost.product_name,
        sku: null, // 从 quotation_items 中获取（如果有的话）
        part_number: null,
        quantity: cost.quantity,
        product_cost: cost.product_cost,
        domestic_transport_allocated: cost.domestic_transport_allocated || 0,
        customs_clearance_allocated: cost.customs_clearance_allocated || 0,
        port_charges_allocated: cost.port_charges_allocated || 0,
        inspection_allocated: cost.inspection_allocated || 0,
        international_freight_allocated: cost.international_freight_allocated || 0,
        insurance_allocated: cost.insurance_allocated || 0,
        import_duty_allocated: cost.import_duty_allocated || 0,
        destination_clearance_allocated: cost.destination_clearance_allocated || 0,
        destination_transport_allocated: cost.destination_transport_allocated || 0,
        allocation_method: cost.allocation_method,
        allocation_ratio: cost.allocation_ratio,
        total_cost_per_unit: cost.total_cost_per_unit,
        selling_price_per_unit: cost.selling_price_per_unit,
        profit_margin: cost.profit_margin,
        currency: quotation.currency || 'CNY'
      }))

      // 插入订单成本明细
      const { error: insertCostError } = await supabase
        .from('order_cost_allocations')
        .insert(orderCostAllocations)

      if (insertCostError) {
        console.warn('警告：插入订单成本明细失败', insertCostError)
      } else {
        console.log(`✅ 成功复制 ${orderCostAllocations.length} 条成本明细到订单`)
      }
    } else {
      console.log('ℹ️ 报价单没有成本明细数据')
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
