import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * GET /api/cost-budget-items/[id]
 * 
 * 获取单个费用明细项
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const { data: item, error } = await supabase
      .from("cost_budget_items")
      .select("*")
      .eq("id", id)
      .single()

    if (error) {
      return NextResponse.json(
        { error: "获取费用项失败", details: error.message },
        { status: 500 }
      )
    }

    if (!item) {
      return NextResponse.json(
        { error: "费用项不存在" },
        { status: 404 }
      )
    }

    return NextResponse.json({ item })

  } catch (error) {
    console.error("获取费用项失败:", error)
    return NextResponse.json(
      { error: "获取费用项失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/cost-budget-items/[id]
 * 
 * 更新单个费用明细项
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const body = await request.json()

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    // 检查是否为产品成本项
    const { data: existingItem } = await supabase
      .from("cost_budget_items")
      .select("is_product_cost")
      .eq("id", id)
      .single()

    if (existingItem?.is_product_cost) {
      return NextResponse.json(
        { error: "产品成本项不允许手动编辑" },
        { status: 403 }
      )
    }

    // 更新费用项
    const { data: item, error: updateError } = await supabase
      .from("cost_budget_items")
      .update({
        estimated_amount: body.estimated_amount,
        quoted_amount: body.quoted_amount,
        confirmed_amount: body.confirmed_amount,
        quantity: body.quantity,
        unit_price: body.unit_price,
        unit: body.unit,
        currency: body.currency,
        notes: body.notes,
        status: body.status,
        reference_source: body.reference_source,
        confidence_score: body.confidence_score,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (updateError) {
      console.error("更新费用项失败:", updateError)
      return NextResponse.json(
        { error: "更新费用项失败", details: updateError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      item,
      message: "费用项更新成功"
    })

  } catch (error) {
    console.error("更新费用项失败:", error)
    return NextResponse.json(
      { error: "更新费用项失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/cost-budget-items/[id]
 * 
 * 删除单个费用明细项（自定义项）
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    // 允许删除所有类型的费用项（包括产品成本项）

    // 删除费用项
    const { error: deleteError } = await supabase
      .from("cost_budget_items")
      .delete()
      .eq("id", id)

    if (deleteError) {
      console.error("删除费用项失败:", deleteError)
      return NextResponse.json(
        { error: "删除费用项失败", details: deleteError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "费用项删除成功"
    })

  } catch (error) {
    console.error("删除费用项失败:", error)
    return NextResponse.json(
      { error: "删除费用项失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}
