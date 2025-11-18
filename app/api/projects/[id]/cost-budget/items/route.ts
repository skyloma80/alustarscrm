import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * GET /api/projects/[id]/cost-budget/items
 * 
 * 获取费用预算的所有明细项
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params
    const supabase = await createClient()

    // 获取项目的费用预算
    const { data: budget, error: budgetError } = await supabase
      .from("cost_budgets")
      .select("id")
      .eq("project_id", projectId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (budgetError) {
      return NextResponse.json(
        { error: "获取费用预算失败", details: budgetError.message },
        { status: 500 }
      )
    }

    if (!budget) {
      return NextResponse.json(
        { error: "费用预算不存在" },
        { status: 404 }
      )
    }

    // 获取费用明细项
    const { data: items, error: itemsError } = await supabase
      .from("cost_budget_items")
      .select("*")
      .eq("budget_id", budget.id)
      .order("category", { ascending: true })
      .order("item_code", { ascending: true })

    if (itemsError) {
      return NextResponse.json(
        { error: "获取费用明细失败", details: itemsError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ items: items || [] })

  } catch (error) {
    console.error("获取费用明细失败:", error)
    return NextResponse.json(
      { error: "获取费用明细失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}

/**
 * POST /api/projects/[id]/cost-budget/items
 * 
 * 批量创建费用明细项
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params
    const supabase = await createClient()
    const body = await request.json()

    // 验证请求数据
    if (!body.budget_id || !body.items || !Array.isArray(body.items)) {
      return NextResponse.json(
        { error: "无效的请求数据" },
        { status: 400 }
      )
    }

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    // 批量插入费用项
    const { data: newItems, error: insertError } = await supabase
      .from("cost_budget_items")
      .insert(
        body.items.map((item: any) => ({
          budget_id: body.budget_id,
          item_code: item.item_code,
          item_name: item.item_name,
          category: item.category,
          quantity: item.quantity || 1,
          unit: item.unit || '项',
          currency: item.currency || 'CNY',
          amount: item.amount || 0,
          amount_cny: item.amount || 0,
          source: item.source || 'MANUAL',
          status: item.status || 'ESTIMATED',
        }))
      )
      .select()

    if (insertError) {
      console.error("创建费用项失败:", insertError)
      return NextResponse.json(
        { error: "创建费用项失败", details: insertError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      items: newItems,
      count: newItems?.length || 0,
      message: "费用项创建成功"
    })

  } catch (error) {
    console.error("创建费用项失败:", error)
    return NextResponse.json(
      { error: "创建费用项失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/projects/[id]/cost-budget/items
 * 
 * 批量更新费用明细项
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params
    const supabase = await createClient()
    const body = await request.json()

    // 验证请求数据
    if (!body.items || !Array.isArray(body.items)) {
      return NextResponse.json(
        { error: "无效的请求数据" },
        { status: 400 }
      )
    }

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    // 更新每个费用项
    const updatePromises = body.items.map((item: any) => {
      // 产品成本项不允许手动编辑
      if (item.is_product_cost) {
        return Promise.resolve({ success: true, skipped: true })
      }

      return supabase
        .from("cost_budget_items")
        .update({
          estimated_amount: item.estimated_amount,
          quoted_amount: item.quoted_amount,
          confirmed_amount: item.confirmed_amount,
          quantity: item.quantity,
          unit_price: item.unit_price,
          notes: item.notes,
          status: item.status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", item.id)
        .eq("budget_id", item.budget_id)
    })

    const results = await Promise.all(updatePromises)
    
    // 检查是否有错误
    const errors = results.filter((r: any) => r.error)
    if (errors.length > 0) {
      console.error("更新费用明细失败:", errors)
      return NextResponse.json(
        { error: "部分费用项更新失败", details: errors },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      updated: results.filter((r: any) => !r.skipped).length,
      skipped: results.filter((r: any) => r.skipped).length,
      message: "费用明细更新成功"
    })

  } catch (error) {
    console.error("更新费用明细失败:", error)
    return NextResponse.json(
      { error: "更新费用明细失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}
