import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

/**
 * GET /api/dashboard/projects
 * 获取最近的项目列表（基于销售订单）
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

    // 获取最近的4个订单（包含客户和项目信息）
    const { data: orders, error } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        status,
        total_amount,
        currency,
        created_at,
        customer:customers (
          id,
          name
        ),
        project:projects (
          id,
          name
        )
      `)
      .order("created_at", { ascending: false })
      .limit(4)

    if (error) {
      console.error("获取项目列表失败:", error)
      return NextResponse.json({ error: "获取项目列表失败" }, { status: 500 })
    }

    // 状态映射
    const statusMap: { [key: string]: { label: string; color: string } } = {
      draft: { 
        label: "草稿", 
        color: "bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-400" 
      },
      confirmed: { 
        label: "已确认", 
        color: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" 
      },
      procurement: { 
        label: "采购中", 
        color: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" 
      },
      ready_to_ship: { 
        label: "待发货", 
        color: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400" 
      },
      shipped: { 
        label: "已发货", 
        color: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400" 
      },
      delivered: { 
        label: "已交付", 
        color: "bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400" 
      },
      completed: { 
        label: "已完成", 
        color: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" 
      },
      cancelled: { 
        label: "已取消", 
        color: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400" 
      },
    }

    // 格式化货币
    const formatCurrency = (amount: string, currency: string) => {
      const value = parseFloat(amount)
      if (isNaN(value)) return "$0"

      const currencySymbols: { [key: string]: string } = {
        USD: "$",
        EUR: "€",
        GBP: "£",
        CNY: "¥",
        JPY: "¥",
      }

      const symbol = currencySymbols[currency] || "$"
      
      if (value >= 1000000) {
        return `${symbol}${(value / 1000000).toFixed(1)}M`
      } else if (value >= 1000) {
        return `${symbol}${(value / 1000).toFixed(0)}k`
      } else {
        return `${symbol}${value.toFixed(0)}`
      }
    }

    // 转换为前端所需格式
    const projects = (orders || []).map((order: any) => {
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

    return NextResponse.json(projects)
  } catch (error) {
    console.error("获取项目列表失败:", error)
    return NextResponse.json(
      { error: "获取项目列表失败" },
      { status: 500 }
    )
  }
}
