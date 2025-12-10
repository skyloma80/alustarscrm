import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

/**
 * GET /api/dashboard
 * 一次性获取Dashboard所有数据
 * 优化：减少6个请求 → 1个请求
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    // 1️⃣ 用户认证（只需一次）
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ error: "未授权" }, { status: 401 })
    }

    // 2️⃣ 并行查询所有数据（使用 Promise.all）
    const firstDayOfMonth = new Date()
    firstDayOfMonth.setDate(1)
    firstDayOfMonth.setHours(0, 0, 0, 0)

    const twelveMonthsAgo = new Date()
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)
    twelveMonthsAgo.setDate(1)

    const [
      // 统计数据
      activeProjectsResult,
      newCustomersResult,
      completedOrdersResult,
      pendingTasksResult,
      
      // 列表数据
      upcomingTasksResult,
      recentOrdersResult,
      activitiesResult,
    ] = await Promise.all([
      // 活跃项目数量
      supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .in("status", ["confirmed", "procurement", "ready_to_ship", "shipped"]),
      
      // 本月新增客户
      supabase
        .from("customers")
        .select("*", { count: "exact", head: true })
        .gte("created_at", firstDayOfMonth.toISOString()),
      
      // 已完成订单（用于收入统计和图表）
      supabase
        .from("orders")
        .select("total_amount, currency, created_at")
        .eq("status", "completed")
        .gte("created_at", twelveMonthsAgo.toISOString())
        .order("created_at", { ascending: true }),
      
      // 待处理任务数量
      supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),
      
      // 待办任务列表（前10个）
      supabase
        .from("tasks")
        .select("id, title, due_date, action_url")
        .eq("status", "pending")
        .order("due_date", { ascending: true, nullsFirst: false })
        .limit(10),
      
      // 最近项目（前4个订单）
      supabase
        .from("orders")
        .select(`
          id,
          order_number,
          status,
          total_amount,
          currency,
          created_at,
          customer:customers (name),
          project:projects (name)
        `)
        .order("created_at", { ascending: false })
        .limit(4),
      
      // 最近活动（前5个）
      supabase
        .from("activities")
        .select("id, type, description, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
    ])

    // 3️⃣ 处理统计数据
    const stats = {
      activeProjects: activeProjectsResult.count || 0,
      newCustomers: newCustomersResult.count || 0,
      pendingTasks: pendingTasksResult.count || 0,
      revenue: 0, // 下面计算
    }

    // 计算本月收入
    if (completedOrdersResult.data) {
      const thisMonth = completedOrdersResult.data.filter((order: any) => {
        const orderDate = new Date(order.created_at)
        return orderDate >= firstDayOfMonth
      })
      stats.revenue = thisMonth.reduce((sum, order) => 
        sum + (parseFloat(order.total_amount) || 0), 0
      )
    }

    // 4️⃣ 处理收入图表数据
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const revenueByMonth: { [key: string]: number } = {}
    const months: string[] = []

    // 初始化12个月
    for (let i = 11; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      months.push(monthKey)
      revenueByMonth[monthKey] = 0
    }

    // 聚合订单数据
    if (completedOrdersResult.data) {
      completedOrdersResult.data.forEach((order: any) => {
        const orderDate = new Date(order.created_at)
        const monthKey = `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(2, '0')}`
        if (revenueByMonth.hasOwnProperty(monthKey)) {
          revenueByMonth[monthKey] += parseFloat(order.total_amount) || 0
        }
      })
    }

    const revenueChart = months.map((monthKey, index) => {
      const date = new Date()
      date.setMonth(date.getMonth() - (11 - index))
      return {
        month: monthNames[date.getMonth()],
        value: Math.round(revenueByMonth[monthKey] || 0),
      }
    })

    // 5️⃣ 处理待办任务
    const tasks = (upcomingTasksResult.data || []).slice(0, 3).map((task: any) => {
      const dueDate = task.due_date ? new Date(task.due_date) : null
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      let icon = "Calendar"
      let iconColor = "text-blue-600 dark:text-blue-400"
      let bgColor = "bg-blue-100 dark:bg-blue-900/30"
      let dueText = task.due_date ? new Date(task.due_date).toLocaleDateString('zh-CN') : '无截止日期'
      
      if (dueDate) {
        const diffDays = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        
        if (diffDays < 0) {
          icon = "AlertCircle"
          iconColor = "text-red-600 dark:text-red-400"
          bgColor = "bg-red-100 dark:bg-red-900/30"
          dueText = '已逾期'
        } else if (diffDays === 0) {
          icon = "AlertCircle"
          iconColor = "text-red-600 dark:text-red-400"
          bgColor = "bg-red-100 dark:bg-red-900/30"
          dueText = '今天到期'
        } else if (diffDays === 1) {
          icon = "Clock"
          iconColor = "text-yellow-600 dark:text-yellow-400"
          bgColor = "bg-yellow-100 dark:bg-yellow-900/30"
          dueText = '明天到期'
        } else if (diffDays <= 7) {
          icon = "Clock"
          iconColor = "text-yellow-600 dark:text-yellow-400"
          bgColor = "bg-yellow-100 dark:bg-yellow-900/30"
          dueText = `${diffDays}天后到期`
        }
      }
      
      return {
        id: task.id,
        title: task.title,
        due: dueText,
        icon,
        iconColor,
        bgColor,
        action_url: task.action_url
      }
    })

    // 6️⃣ 处理最近项目
    const statusMap: { [key: string]: { label: string; color: string } } = {
      draft: { label: "草稿", color: "bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-400" },
      confirmed: { label: "已确认", color: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" },
      procurement: { label: "采购中", color: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" },
      ready_to_ship: { label: "待发货", color: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400" },
      shipped: { label: "已发货", color: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400" },
      delivered: { label: "已交付", color: "bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400" },
      completed: { label: "已完成", color: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" },
      cancelled: { label: "已取消", color: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400" },
    }

    const formatCurrency = (amount: string, currency: string) => {
      const value = parseFloat(amount)
      if (isNaN(value)) return "$0"
      const currencySymbols: { [key: string]: string } = {
        USD: "$", EUR: "€", GBP: "£", CNY: "¥", JPY: "¥"
      }
      const symbol = currencySymbols[currency] || "$"
      if (value >= 1000000) return `${symbol}${(value / 1000000).toFixed(1)}M`
      if (value >= 1000) return `${symbol}${(value / 1000).toFixed(0)}k`
      return `${symbol}${value.toFixed(0)}`
    }

    const projects = (recentOrdersResult.data || []).map((order: any) => {
      const statusInfo = statusMap[order.status] || statusMap.draft
      return {
        id: order.id,
        name: order.project?.name || "未命名项目",
        pid: order.order_number,
        customer: order.customer?.name || "未知客户",
        status: statusInfo.label,
        statusColor: statusInfo.color,
        value: formatCurrency(order.total_amount, order.currency),
      }
    })

    // 7️⃣ 处理最近活动
    const activities = (activitiesResult.data || []).map((activity: any) => {
      const typeColors: { [key: string]: string } = {
        order_created: "bg-blue-500",
        order_updated: "bg-yellow-500",
        payment_received: "bg-green-500",
        document_uploaded: "bg-purple-500",
      }
      
      return {
        title: activity.description,
        time: new Date(activity.created_at).toLocaleString('zh-CN', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        color: typeColors[activity.type] || "bg-gray-500"
      }
    })

    // 8️⃣ 返回所有数据（一次性）
    return NextResponse.json({
      stats,              // 顶部统计卡片
      revenueChart,       // 收入图表
      tasks,              // 待办任务
      projects,           // 最近项目
      activities,         // 最近活动
      taskStats: {        // 任务统计（如果需要）
        total: pendingTasksResult.count || 0,
        pending: pendingTasksResult.count || 0,
      }
    })

  } catch (error) {
    console.error("获取Dashboard数据失败:", error)
    return NextResponse.json(
      { error: "获取Dashboard数据失败" },
      { status: 500 }
    )
  }
}
