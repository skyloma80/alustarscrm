import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * GET /api/projects/[id]/products
 * 
 * 获取项目关联的所有产品
 * 通过 products_projects 关联表查询
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params
    const supabase = await createClient()

    // 通过 products_projects 关联表获取项目产品
    const { data: productLinks, error: linkError } = await supabase
      .from("products_projects")
      .select("product_id")
      .eq("project_id", projectId)

    if (linkError) {
      console.error("获取产品关联失败:", linkError)
      return NextResponse.json(
        { error: "获取产品关联失败", details: linkError.message },
        { status: 500 }
      )
    }

    // 如果没有关联产品
    if (!productLinks || productLinks.length === 0) {
      return NextResponse.json({
        products: [],
        count: 0,
        message: "该项目暂无关联产品"
      })
    }

    // 获取产品详情
    const productIds = productLinks.map(link => link.product_id)
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select(`
        id,
        sku,
        name,
        price_with_tax,
        price_without_tax,
        weight,
        volume,
        unit,
        moq,
        status
      `)
      .in("id", productIds)

    if (productsError) {
      console.error("获取产品详情失败:", productsError)
      return NextResponse.json(
        { error: "获取产品详情失败", details: productsError.message },
        { status: 500 }
      )
    }

    // 获取项目的PO订单，用于获取实际采购数量
    const { data: poOrders } = await supabase
      .from("purchase_orders")
      .select("id")
      .eq("project_id", projectId)
      .in("status", ["Draft", "Confirmed", "Completed"])

    // 获取PO订单项，汇总每个产品的数量
    const productQuantities: Record<string, number> = {}
    if (poOrders && poOrders.length > 0) {
      const poIds = poOrders.map(po => po.id)
      const { data: poItems } = await supabase
        .from("purchase_order_items")
        .select("product_id, quantity")
        .in("purchase_order_id", poIds)

      if (poItems) {
        poItems.forEach(item => {
          if (item.product_id) {
            productQuantities[item.product_id] = (productQuantities[item.product_id] || 0) + item.quantity
          }
        })
      }
    }

    // 转换为费用分摊计算器需要的格式
    const formattedProducts = products.map(product => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      quantity: productQuantities[product.id] || product.moq || 1, // 优先使用PO数量，其次MOQ
      unit_price: product.price_with_tax || 0,
      weight: product.weight,
      volume: product.volume,
    }))

    return NextResponse.json({
      products: formattedProducts,
      count: formattedProducts.length,
      message: `找到 ${formattedProducts.length} 个产品`
    })

  } catch (error) {
    console.error("获取项目产品失败:", error)
    return NextResponse.json(
      { error: "获取项目产品失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}
