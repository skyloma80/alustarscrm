import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/tasks/stats - 获取任务统计
export async function GET(request: Request) {
  const supabase = await createClient()

  try {
    // 1. 总任务统计
    const { count: totalTasks } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })

    // 2. 按状态统计
    const { count: pendingCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')

    const { count: inProgressCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'in_progress')

    const { count: completedCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completed')

    const { count: overdueCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'overdue')

    // 3. 按优先级统计（仅待处理和进行中的任务）
    const { count: urgentCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('priority', 'urgent')
      .in('status', ['pending', 'in_progress'])

    const { count: highCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('priority', 'high')
      .in('status', ['pending', 'in_progress'])

    // 4. 今日到期任务
    const today = new Date().toISOString().split('T')[0]
    const { count: dueTodayCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('due_date', today)
      .in('status', ['pending', 'in_progress'])

    // 5. 本周到期任务
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const { count: dueThisWeekCount } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .gte('due_date', today)
      .lte('due_date', nextWeek)
      .in('status', ['pending', 'in_progress'])

    // 6. 按类型统计（前5种）
    const { data: typeStats } = await supabase
      .from('tasks')
      .select('task_type')
      .in('status', ['pending', 'in_progress'])

    const typeCount: { [key: string]: number } = {}
    typeStats?.forEach(task => {
      typeCount[task.task_type] = (typeCount[task.task_type] || 0) + 1
    })

    return NextResponse.json({
      total: totalTasks || 0,
      byStatus: {
        pending: pendingCount || 0,
        in_progress: inProgressCount || 0,
        completed: completedCount || 0,
        overdue: overdueCount || 0
      },
      byPriority: {
        urgent: urgentCount || 0,
        high: highCount || 0
      },
      byDueDate: {
        due_today: dueTodayCount || 0,
        due_this_week: dueThisWeekCount || 0
      },
      byType: typeCount
    })

  } catch (error: any) {
    console.error('❌ 获取任务统计失败:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
