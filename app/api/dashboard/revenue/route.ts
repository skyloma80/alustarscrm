import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

/**
 * GET /api/dashboard/revenue
 * 获取月度收入数据（最近12个月）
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

    // 计算12个月前的日期
    const twelveMonthsAgo = new Date()
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)
    twelveMonthsAgo.setDate(1)
    twelveMonthsAgo.setHours(0, 0, 0, 0)

    // 获取最近12个月已完成订单的数据
    const { data: orders, error } = await supabase
      .from("orders")
      .select("total_amount, currency, created_at")
      .eq("status", "completed")
      .gte("created_at", twelveMonthsAgo.toISOString())
      .order("created_at", { ascending: true })

    if (error) {
      console.error("获取收入数据失败:", error)
      return NextResponse.json({ error: "获取收入数据失败" }, { status: 500 })
    }

    // 初始化12个月的数据结构
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const revenueByMonth: { [key: string]: number } = {}
    
    // 获取最近12个月的月份
    const months: string[] = []
    for (let i = 11; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const monthLabel = monthNames[date.getMonth()]
      months.push(monthKey)
      revenueByMonth[monthKey] = 0
    }

    // 聚合订单数据到对应月份
    if (orders) {
      orders.forEach((order) => {
        const orderDate = new Date(order.created_at)
        const monthKey = `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(2, '0')}`
        
        if (revenueByMonth.hasOwnProperty(monthKey)) {
          // 简化处理：直接累加金额（实际应该根据汇率转换）
          revenueByMonth[monthKey] += parseFloat(order.total_amount) || 0
        }
      })
    }

    // 转换为图表所需格式
    const chartData = months.map((monthKey, index) => {
      const date = new Date()
      date.setMonth(date.getMonth() - (11 - index))
      return {
        month: monthNames[date.getMonth()],
        value: Math.round(revenueByMonth[monthKey] || 0),
      }
    })

    return NextResponse.json(chartData)
  } catch (error) {
    console.error("获取收入数据失败:", error)
    return NextResponse.json(
      { error: "获取收入数据失败" },
      { status: 500 }
    )
  }
}
