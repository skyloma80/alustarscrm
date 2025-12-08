import { createClient, createAdminClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

/**
 * GET /api/dashboard/activities
 * 获取最近的系统活动记录
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminClient = createAdminClient()
    
    // 获取limit参数，默认5条
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '5')

    // 获取当前用户
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "未授权" }, { status: 401 })
    }

    const activities: any[] = []
    
    // 根据limit调整每个查询的数量（现在有6种活动类型）
    const queryLimit = Math.max(2, Math.ceil(limit / 6))
    
    // 🚀 优化：缓存用户信息，避免重复查询
    const userCache = new Map<string, { name: string, email: string }>()
    
    // 辅助函数：获取用户信息（带缓存）
    const getUserInfo = async (userId: string): Promise<string> => {
      if (!userId || typeof userId !== 'string') {
        return '未知用户'
      }
      
      // 检查缓存
      if (userCache.has(userId)) {
        const cached = userCache.get(userId)!
        return cached.name || cached.email.split('@')[0] || '未知用户'
      }
      
      // 查询用户信息
      const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(userId)
      
      if (userError || !userData?.user) {
        return '未知用户'
      }
      
      const metadata = userData.user.user_metadata || {}
      const email = userData.user.email || ''
      const userName = metadata.name || email.split('@')[0] || '未知用户'
      
      // 缓存结果
      userCache.set(userId, { name: metadata.name || '', email })
      
      return userName
    }

    // 1. 获取最近创建的销售订单
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        created_at,
        created_by,
        project:projects(name)
      `)
      .order("created_at", { ascending: false })
      .limit(queryLimit)
    
    if (ordersError) {
      console.error('获取订单失败:', ordersError)
    }
    
    // 只在开发环境输出日志
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 查询到 ${orders?.length || 0} 个订单`)
    }

    if (orders) {
      // 🚀 并行获取所有用户信息
      const userPromises = orders.map(order => getUserInfo(order.created_by))
      const userNames = await Promise.all(userPromises)
      
      orders.forEach((order, index) => {
        const userName = userNames[index]
        const projectName = (order as any).project?.name
        const displayText = projectName 
          ? `${order.order_number} (${projectName})`
          : order.order_number
        
        activities.push({
          title: `${userName} 创建了销售订单: ${displayText}`,
          time: order.created_at,
          color: "bg-primary",
          type: "order",
          user: userName,
        })
      })
    }

    // 2. 获取最近的报价单
    const { data: quotations } = await supabase
      .from("quotations")
      .select(`
        id,
        quotation_number,
        customer:customers(name),
        created_at,
        created_by
      `)
      .order("created_at", { ascending: false })
      .limit(queryLimit)

    if (quotations) {
      const userPromises = quotations.map(q => getUserInfo(q.created_by))
      const userNames = await Promise.all(userPromises)
      
      quotations.forEach((quote, index) => {
        const userName = userNames[index]
        const customerName = (quote as any).customer?.name || '客户'
        
        activities.push({
          title: `${userName} 发送报价单 ${quote.quotation_number} 给 ${customerName}`,
          time: quote.created_at,
          color: "bg-green-500",
          type: "quotation",
          user: userName,
        })
      })
    }

    // 3. 获取最近的采购订单
    const { data: purchaseOrders } = await supabase
      .from("purchase_orders")
      .select(`
        id,
        po_number,
        supplier:suppliers(name),
        created_at,
        created_by
      `)
      .order("created_at", { ascending: false })
      .limit(queryLimit)

    if (purchaseOrders) {
      const userPromises = purchaseOrders.map(po => getUserInfo(po.created_by))
      const userNames = await Promise.all(userPromises)
      
      purchaseOrders.forEach((po, index) => {
        const userName = userNames[index]
        const supplierName = (po as any).supplier?.name || '供应商'
        
        activities.push({
          title: `${userName} 创建了采购订单: ${po.po_number} (${supplierName})`,
          time: po.created_at,
          color: "bg-blue-500",
          type: "purchase_order",
          user: userName,
        })
      })
    }

    // 4. 获取最近的客户
    const { data: customers } = await supabase
      .from("customers")
      .select(`
        id,
        name,
        created_at,
        created_by
      `)
      .order("created_at", { ascending: false })
      .limit(queryLimit)

    if (customers) {
      const userPromises = customers.map(c => getUserInfo(c.created_by))
      const userNames = await Promise.all(userPromises)
      
      customers.forEach((customer, index) => {
        const userName = userNames[index]
        
        activities.push({
          title: `${userName} 创建了客户: ${customer.name}`,
          time: customer.created_at,
          color: "bg-yellow-500",
          type: "customer",
          user: userName,
        })
      })
    }

    // 5. 获取最近创建的项目
    const { data: projects } = await supabase
      .from("projects")
      .select(`
        id,
        name,
        customer:customers(name),
        created_at,
        created_by
      `)
      .order("created_at", { ascending: false })
      .limit(queryLimit)

    if (projects) {
      const userPromises = projects.map(p => getUserInfo(p.created_by))
      const userNames = await Promise.all(userPromises)
      
      projects.forEach((project, index) => {
        const userName = userNames[index]
        const customerName = (project as any).customer?.name || '客户'
        
        activities.push({
          title: `${userName} 创建了项目: ${project.name} (${customerName})`,
          time: project.created_at,
          color: "bg-indigo-500",
          type: "project",
          user: userName,
        })
      })
    }

    // 6. 获取最近的发票
    const { data: invoices } = await supabase
      .from("invoices")
      .select(`
        id,
        invoice_number,
        created_at,
        created_by
      `)
      .order("created_at", { ascending: false })
      .limit(queryLimit)

    if (invoices) {
      const userPromises = invoices.map(i => getUserInfo(i.created_by))
      const userNames = await Promise.all(userPromises)
      
      invoices.forEach((invoice, index) => {
        const userName = userNames[index]
        
        activities.push({
          title: `${userName} 生成了形式发票 ${invoice.invoice_number}`,
          time: invoice.created_at,
          color: "bg-purple-500",
          type: "invoice",
          user: userName,
        })
      })
    }

    // 按时间排序并取前limit条
    if (process.env.NODE_ENV === 'development') {
      console.log(`📋 总共收集到 ${activities.length} 条活动记录`)
    }
    activities.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    const recentActivities = activities.slice(0, limit)
    if (process.env.NODE_ENV === 'development') {
      console.log(`📤 返回最近 ${recentActivities.length} 条活动`)
    }

    // 格式化时间显示
    const formatTime = (timestamp: string) => {
      const date = new Date(timestamp)
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMs / 3600000)
      const diffDays = Math.floor(diffMs / 86400000)

      if (diffMins < 1) {
        return "刚刚"
      } else if (diffMins < 60) {
        return `${diffMins}分钟前`
      } else if (diffHours < 24) {
        return `${diffHours}小时前`
      } else if (diffDays === 1) {
        return "昨天"
      } else if (diffDays < 7) {
        return `${diffDays}天前`
      } else {
        return date.toLocaleDateString("zh-CN", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        })
      }
    }

    // 转换为前端所需格式
    const formattedActivities = recentActivities.map((activity) => ({
      title: activity.title,
      time: formatTime(activity.time),
      color: activity.color,
      user: activity.user,
      type: activity.type,
    }))

    return NextResponse.json(formattedActivities)
  } catch (error) {
    console.error("获取活动记录失败:", error)
    return NextResponse.json(
      { error: "获取活动记录失败" },
      { status: 500 }
    )
  }
}
