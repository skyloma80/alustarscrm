import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

/**
 * 导出订单列表为CSV
 * GET /api/orders/export?status=confirmed&customer_id=xxx
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const searchParams = request.nextUrl.searchParams
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // 构建查询
    let query = supabase
      .from('orders')
      .select(`
        *,
        projects:project_id (
          name,
          customers (
            name,
            short_name
          )
        )
      `)
      .order('created_at', { ascending: false })

    // 应用筛选条件
    const status = searchParams.get('status')
    const customerId = searchParams.get('customer_id')
    const projectId = searchParams.get('project_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }
    if (customerId) {
      query = query.eq('customer_id', customerId)
    }
    if (projectId) {
      query = query.eq('project_id', projectId)
    }
    if (startDate) {
      query = query.gte('created_at', startDate)
    }
    if (endDate) {
      query = query.lte('created_at', endDate)
    }

    const { data: orders, error } = await query

    if (error) {
      console.error("Error fetching orders for export:", error)
      return NextResponse.json(
        { error: "Failed to fetch orders", details: error.message },
        { status: 500 }
      )
    }

    // 生成CSV内容
    const csvHeaders = [
      '订单号',
      '客户',
      '项目',
      '状态',
      '总金额',
      '币种',
      '订单日期',
      '交货日期',
      'Incoterm',
      '付款条款',
      '备注'
    ]

    const statusLabels: Record<string, string> = {
      'draft': '草稿',
      'confirmed': '已确认',
      'procurement': '采购中',
      'ready_to_ship': '待发货',
      'shipped': '已发货',
      'delivered': '已交付',
      'completed': '已完成',
      'cancelled': '已取消'
    }

    const csvRows = orders?.map(order => {
      const project = (order as any).projects
      const customer = project?.customers
      const customerName = customer?.short_name || customer?.name || '-'
      const projectName = project?.name || '-'

      return [
        order.order_number || '-',
        customerName,
        projectName,
        statusLabels[order.status] || order.status,
        order.total_amount?.toString() || '0',
        order.currency || 'USD',
        order.order_date || '-',
        order.delivery_date || '-',
        order.incoterm || '-',
        order.payment_term || '-',
        (order.notes || '-').replace(/[\r\n,]/g, ' ')
      ]
    }) || []

    // 构建CSV字符串
    const csvContent = [
      csvHeaders.join(','),
      ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    // 添加BOM以支持Excel正确显示中文
    const bom = '\uFEFF'
    const csvWithBom = bom + csvContent

    // 生成文件名
    const timestamp = new Date().toISOString().split('T')[0]
    const filename = `orders_export_${timestamp}.csv`

    return new NextResponse(csvWithBom, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })

  } catch (error: any) {
    console.error("Error in GET /api/orders/export:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    )
  }
}
