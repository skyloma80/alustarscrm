import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/orders/stats - 获取订单统计
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    let query = supabase.from('orders').select('*')

    if (startDate) {
      query = query.gte('order_date', startDate)
    }
    if (endDate) {
      query = query.lte('order_date', endDate)
    }

    const { data: orders, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // 统计数据
    const stats = {
      total_orders: orders?.length || 0,
      total_amount: orders?.reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0) || 0,
      paid_amount: orders?.reduce((sum, o) => sum + parseFloat(o.paid_amount || 0), 0) || 0,
      by_status: {} as Record<string, number>,
      by_currency: {} as Record<string, { count: number; amount: number }>,
      recent_orders: orders?.slice(0, 10) || []
    }

    // 按状态统计
    orders?.forEach(order => {
      const status = order.status || 'unknown'
      stats.by_status[status] = (stats.by_status[status] || 0) + 1
    })

    // 按币种统计
    orders?.forEach(order => {
      const currency = order.currency || 'USD'
      if (!stats.by_currency[currency]) {
        stats.by_currency[currency] = { count: 0, amount: 0 }
      }
      stats.by_currency[currency].count++
      stats.by_currency[currency].amount += parseFloat(order.total_amount || 0)
    })

    return NextResponse.json({ stats })
  } catch (error) {
    console.error('获取统计失败:', error)
    return NextResponse.json({ error: '获取统计失败' }, { status: 500 })
  }
}
