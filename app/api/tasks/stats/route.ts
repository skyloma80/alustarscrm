import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/tasks/stats - 获取任务统计
export async function GET(request: Request) {
  const supabase = await createClient()

  try {
    const startTime = Date.now()
    
    // 🚀 优化：一次查询获取所有任务，在内存中统计
    const { data: allTasks, error } = await supabase
      .from('tasks')
      .select('status, priority, due_date, task_type')
    
    if (error) throw error
    
    // 准备日期范围
    const today = new Date().toISOString().split('T')[0]
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    
    // 初始化统计对象
    const stats = {
      total: allTasks?.length || 0,
      byStatus: {
        pending: 0,
        in_progress: 0,
        completed: 0,
        overdue: 0
      },
      byPriority: {
        urgent: 0,
        high: 0
      },
      byDueDate: {
        due_today: 0,
        due_this_week: 0
      },
      byType: {} as { [key: string]: number }
    }
    
    // 🚀 一次遍历完成所有统计
    allTasks?.forEach(task => {
      // 按状态统计
      if (task.status in stats.byStatus) {
        stats.byStatus[task.status as keyof typeof stats.byStatus]++
      }
      
      // 按优先级统计（仅待处理和进行中）
      if (task.status === 'pending' || task.status === 'in_progress') {
        if (task.priority === 'urgent') stats.byPriority.urgent++
        if (task.priority === 'high') stats.byPriority.high++
        
        // 按到期日期统计
        if (task.due_date) {
          if (task.due_date === today) {
            stats.byDueDate.due_today++
          }
          if (task.due_date >= today && task.due_date <= nextWeek) {
            stats.byDueDate.due_this_week++
          }
        }
        
        // 按类型统计
        if (task.task_type) {
          stats.byType[task.task_type] = (stats.byType[task.task_type] || 0) + 1
        }
      }
    })
    
    if (process.env.NODE_ENV === 'development') {
      const queryTime = Date.now() - startTime
      console.log(`📊 任务统计完成: ${queryTime}ms (优化后)`)
    }

    return NextResponse.json(stats)

  } catch (error: any) {
    console.error('❌ 获取任务统计失败:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
