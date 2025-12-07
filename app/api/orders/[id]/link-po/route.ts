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

    // 验证销售订单存在
    const { data: order } = await supabase
      .from('orders')
      .select(`
        id, 
        order_number, 
        project_id,
        projects!project_id (id, project_number, name)
      `)
      .eq('id', id)
      .single()

    if (!order) {
      return NextResponse.json({ error: '销售订单不存在' }, { status: 404 })
    }

    const project = order.projects as any
    const actualProjectId = project?.id || order.project_id

    // 验证采购订单属于同一项目
    const { data: purchaseOrders } = await supabase
      .from('purchase_orders')
      .select('id, po_number, project_id')
      .in('id', purchase_order_ids)

    const invalidPOs = purchaseOrders?.filter(po => po.project_id !== actualProjectId)
    if (invalidPOs && invalidPOs.length > 0) {
      return NextResponse.json({ 
        error: '采购订单必须属于同一项目',
        invalid_pos: invalidPOs.map(po => po.po_number)
      }, { status: 400 })
    }

    // 更新采购订单的 sales_order_id 字段，建立显式关联
    const { error: updateError } = await supabase
      .from('purchase_orders')
      .update({ sales_order_id: id })
      .in('id', purchase_order_ids)

    if (updateError) {
      console.error('更新采购订单失败:', updateError)
      return NextResponse.json({ 
        error: '关联失败',
        details: updateError.message 
      }, { status: 500 })
    }

    console.log(`✅ 关联成功: 订单 ${order.order_number} 与 ${purchase_order_ids.length} 个采购订单`)
    console.log(`   项目: ${project?.name} (${project?.project_number})`)
    console.log(`   已更新采购订单的 sales_order_id = ${id}`)

    return NextResponse.json({ 
      success: true,
      message: `成功关联 ${purchase_order_ids.length} 个采购订单`,
      linked_count: purchase_order_ids.length
    })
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

    // 获取销售订单信息
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        id, 
        order_number, 
        project_id,
        projects!project_id (
          id,
          project_number,
          name
        )
      `)
      .eq('id', id)
      .single()

    if (orderError) {
      console.error('❌ 查询销售订单失败:', orderError)
      return NextResponse.json({ error: orderError.message }, { status: 500 })
    }

    if (!order) {
      console.error('❌ 销售订单不存在:', id)
      return NextResponse.json({ available_pos: [] })
    }

    const project = order.projects as any
    const actualProjectId = project?.id || order.project_id

    console.log(`📋 销售订单: ${order.order_number}`)
    console.log(`📋 项目信息: ${project?.name || '未知'} (编号: ${project?.project_number || order.project_id})`)
    console.log(`📋 项目UUID: ${actualProjectId}`)

    if (!actualProjectId) {
      console.warn('⚠️ 销售订单没有关联项目，无法查询采购订单')
      return NextResponse.json({ available_pos: [] })
    }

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

    // 先查询所有采购订单（调试用）
    const { data: allPOs } = await supabase
      .from('purchase_orders')
      .select(`
        id,
        po_number,
        project_id,
        rfq_id,
        status,
        currency
      `)
      .limit(50)

    console.log(`📊 数据库中所有采购订单 (前50条):`)
    allPOs?.forEach(po => {
      console.log(`  - ${po.po_number}: project_id=${po.project_id}, status=${po.status}, currency=${po.currency || '无'}`)
    })

    // 查找同项目下的采购订单
    const { data: availablePOs, error } = await supabase
      .from('purchase_orders')
      .select(`
        id,
        po_number,
        supplier_id,
        subtotal,
        tax_amount,
        grand_total,
        currency,
        status,
        project_id,
        rfq_id,
        suppliers(name),
        purchase_order_items(product_id, sku, product_name, quantity)
      `)
      .eq('project_id', actualProjectId)
      .in('status', ['draft', 'pending', 'confirmed', 'sent'])  // 使用小写状态值

    if (error) {
      console.error('查询采购订单失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log(`🔍 查询条件: project_id = ${actualProjectId}`)
    console.log(`🔍 找到 ${availablePOs?.length || 0} 个同项目采购订单`)
    
    if (availablePOs && availablePOs.length > 0) {
      availablePOs.forEach(po => {
        console.log(`  📦 采购订单: ${po.po_number}, 状态: ${po.status}, 项目ID: ${po.project_id}`)
      })
    } else {
      console.warn('⚠️ 该项目下没有符合条件的采购订单')
      console.log('💡 提示: 采购订单状态必须是 Draft, Pending, Confirmed, Sent 之一')
    }

    console.log(`📦 销售订单产品: ${orderItems.length} 个`)
    console.log(`  - Product IDs: ${productIds.join(', ') || '无'}`)
    console.log(`  - SKUs: ${skus.join(', ') || '无'}`)

    // 筛选包含相同产品的采购订单
    const filtered = availablePOs?.filter(po => {
      const poItems = po.purchase_order_items || []
      const hasMatchingProducts = poItems.some(item => 
        productIds.includes(item.product_id) || skus.includes(item.sku)
      )
      if (poItems.length > 0) {
        const poProductIds = poItems.map(i => i.product_id).filter(Boolean)
        const poSkus = poItems.map(i => i.sku).filter(Boolean)
        console.log(`  - PO ${po.po_number}: ${hasMatchingProducts ? '✅ 匹配' : '❌ 不匹配'}`)
        console.log(`    产品: ${poProductIds.join(', ') || '无'}, SKUs: ${poSkus.join(', ') || '无'}`)
      } else {
        console.log(`  - PO ${po.po_number}: ⚠️ 没有明细`)
      }
      return hasMatchingProducts
    })

    console.log(`✅ 返回 ${filtered?.length || 0} 个可关联的采购订单`)

    return NextResponse.json({ available_pos: filtered || [] })
  } catch (error) {
    console.error('获取可关联采购订单失败:', error)
    return NextResponse.json({ error: '获取失败' }, { status: 500 })
  }
}

// DELETE /api/orders/[id]/link-po - 取消关联采购订单
export async function DELETE(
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

    // 验证销售订单存在
    const { data: order } = await supabase
      .from('orders')
      .select('id, order_number')
      .eq('id', id)
      .single()

    if (!order) {
      return NextResponse.json({ error: '销售订单不存在' }, { status: 404 })
    }

    // 取消关联：将采购订单的 sales_order_id 设置为 null
    const { error: updateError } = await supabase
      .from('purchase_orders')
      .update({ sales_order_id: null })
      .in('id', purchase_order_ids)
      .eq('sales_order_id', id) // 只取消与当前订单的关联

    if (updateError) {
      console.error('取消关联失败:', updateError)
      return NextResponse.json({ 
        error: '取消关联失败',
        details: updateError.message 
      }, { status: 500 })
    }

    console.log(`✅ 取消关联: 订单 ${order.order_number} 与 ${purchase_order_ids.length} 个采购订单`)

    return NextResponse.json({ 
      success: true,
      message: `成功取消 ${purchase_order_ids.length} 个采购订单的关联`,
      unlinked_count: purchase_order_ids.length
    })
  } catch (error) {
    console.error('取消关联采购订单失败:', error)
    return NextResponse.json({ error: '取消关联失败' }, { status: 500 })
  }
}
