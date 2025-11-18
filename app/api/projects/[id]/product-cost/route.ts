import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * GET /api/projects/[id]/product-cost
 * 
 * 从项目的PO采购订单汇总产品成本
 * 
 * 查询参数：
 * - po_ids: 可选，逗号分隔的PO ID列表，不传则返回所有PO供选择
 * 
 * 业务逻辑说明：
 * 1. 用户可以选择特定的PO计入费用预算（更灵活）
 * 2. 不同批次/不同报价可能需要不同的PO组合
 * 3. 费用预算计算阶段，PO通常还是草稿状态
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params
    const supabase = await createClient()
    
    // 获取查询参数：选择的PO ID列表
    const { searchParams } = new URL(request.url)
    const poIdsParam = searchParams.get('po_ids')
    const selectedPoIds = poIdsParam ? poIdsParam.split(',').filter(Boolean) : null

    // 构建查询
    let query = supabase
      .from("purchase_orders")
      .select(`
        id,
        po_number,
        supplier_id,
        status,
        grand_total,
        created_at,
        suppliers (
          id,
          name
        )
      `)
      .eq("project_id", projectId)
      .in("status", ["DRAFT", "CONFIRMED", "COMPLETED"])
    
    // 如果指定了PO ID列表，则只查询这些PO
    if (selectedPoIds && selectedPoIds.length > 0) {
      query = query.in("id", selectedPoIds)
    }
    
    const { data: purchaseOrders, error: poError } = await query.order("created_at", { ascending: false })

    if (poError) {
      console.error("获取PO订单失败:", poError)
      return NextResponse.json(
        { error: "获取采购订单失败", details: poError.message },
        { status: 500 }
      )
    }

    // 如果没有PO订单
    if (!purchaseOrders || purchaseOrders.length === 0) {
      return NextResponse.json({
        total_cost: 0,
        po_count: 0,
        po_list: [],
        currency: "CNY",
        message: "该项目暂无采购订单"
      })
    }

    // 计算总成本
    const totalCost = purchaseOrders.reduce((sum, po) => {
      return sum + (po.grand_total || 0)
    }, 0)

    // 获取每个PO的产品明细
    const poListWithDetails = await Promise.all(
      purchaseOrders.map(async (po) => {
        // 获取PO的产品明细
        const { data: items } = await supabase
          .from("purchase_order_items")
          .select(`
            id,
            product_id,
            quantity,
            unit_cost,
            total,
            products (
              id,
              name,
              sku
            )
          `)
          .eq("purchase_order_id", po.id)

        const supplier = po.suppliers as any
        
        return {
          po_id: po.id,
          po_number: po.po_number,
          supplier_id: po.supplier_id,
          supplier_name: supplier?.name || "未知供应商",
          status: po.status,
          total_amount: po.grand_total || 0,
          items: items?.map(item => {
            const product = item.products as any
            return {
              product_id: item.product_id,
              product_name: product?.name || "未知产品",
              product_sku: product?.sku || "",
              quantity: item.quantity,
              unit_price: item.unit_cost,
              total_price: item.total,
            }
          }) || []
        }
      })
    )

    // 返回汇总结果
    return NextResponse.json({
      total_cost: totalCost,
      po_count: purchaseOrders.length,
      po_list: poListWithDetails,
      currency: "CNY",
      last_updated: new Date().toISOString(),
      message: `成功汇总 ${purchaseOrders.length} 个采购订单的产品成本`
    })

  } catch (error) {
    console.error("产品成本汇总失败:", error)
    return NextResponse.json(
      { error: "产品成本汇总失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}
