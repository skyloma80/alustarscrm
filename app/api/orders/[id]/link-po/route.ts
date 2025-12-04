import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/orders/[id]/link-po - 关联采购订单
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const { purchase_order_ids } = await request.json()

    if (!purchase_order_ids || !Array.isArray(purchase_order_ids)) {
      return NextResponse.json({ error: '缺少采购订单ID' }, { status: 400 })
    }

    // 更新采购订单，关联到销售订单
    const { error } = await supabase
      .from('purchase_orders')
      .update({ sales_order_id: id })
      .in('id', purchase_order_ids)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('关联采购订单失败:', error)
    return NextResponse.json({ error: '关联采购订单失败' }, { status: 500 })
  }
}

// GET /api/orders/[id]/link-po - 获取可关联的采购订单
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    // 获取订单产品
    const { data: orderItems } = await supabase
      .from('order_items')
      .select('product_id, sku')
      .eq('order_id', id)

    if (!orderItems || orderItems.length === 0) {
      return NextResponse.json({ available_pos: [] })
    }

    const productIds = orderItems.map(item => item.product_id).filter(Boolean)
    const skus = orderItems.map(item => item.sku).filter(Boolean)

    // 查找未关联的采购订单
    const { data: availablePOs } = await supabase
      .from('purchase_orders')
      .select(`
        id,
        po_number,
        supplier_id,
        total_amount,
        currency,
        status,
        suppliers(name),
        purchase_order_items(product_id, sku, product_name, quantity)
      `)
      .is('sales_order_id', null)
      .in('status', ['pending', 'confirmed'])

    // 筛选包含相同产品的采购订单
    const filtered = availablePOs?.filter(po => {
      const poItems = po.purchase_order_items || []
      return poItems.some(item => 
        productIds.includes(item.product_id) || skus.includes(item.sku)
      )
    })

    return NextResponse.json({ available_pos: filtered || [] })
  } catch (error) {
    console.error('获取可关联采购订单失败:', error)
    return NextResponse.json({ error: '获取失败' }, { status: 500 })
  }
}
