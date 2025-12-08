import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

/**
 * GET /api/dashboard/stats
 * 获取仪表板统计数据
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    // 获取当前用户
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "未授权" }, { status: 401 })
    }

    // 1. 活跃项目数量（状态为进行中的销售订单）
    const { count: activeProjectsCount, error: projectsError } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .in("status", ["confirmed", "procurement", "ready_to_ship", "shipped"])

    if (projectsError) {
      console.error("获取活跃项目失败:", projectsError)
    }

    // 2. 本月新增客户数量
    const firstDayOfMonth = new Date()
    firstDayOfMonth.setDate(1)
    firstDayOfMonth.setHours(0, 0, 0, 0)

    const { count: newCustomersCount, error: customersError } = await supabase
      .from("customers")
      .select("*", { count: "exact", head: true })
      .gte("created_at", firstDayOfMonth.toISOString())

    if (customersError) {
      console.error("获取新客户失败:", customersError)
    }

    // 3. 本月总收入（已完成的订单）
    const { data: revenueData, error: revenueError } = await supabase
      .from("orders")
      .select("total_amount, currency")
      .eq("status", "completed")
      .gte("created_at", firstDayOfMonth.toISOString())

    let totalRevenue = 0
    if (!revenueError && revenueData) {
      // 简化处理：统一计算为USD（实际应该根据汇率转换）
      totalRevenue = revenueData.reduce((sum, order) => {
        // 如果有currency字段，可以根据汇率转换
        // 这里简化处理，直接累加
        return sum + (parseFloat(order.total_amount) || 0)
      }, 0)
    }

    // 4. 待处理任务数量（从tasks表获取）
    const { count: pendingTasksCount, error: tasksError } = await supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending")

    if (tasksError) {
      console.error("获取待处理任务失败:", tasksError)
    }

    return NextResponse.json({
      activeProjects: activeProjectsCount || 0,
      newCustomers: newCustomersCount || 0,
      revenue: totalRevenue,
      pendingTasks: pendingTasksCount || 0,
    })
  } catch (error) {
    console.error("获取仪表板统计数据失败:", error)
    return NextResponse.json(
      { error: "获取统计数据失败" },
      { status: 500 }
    )
  }
}
