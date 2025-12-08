import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// POST /api/tasks/check-overdue - 检查并标记逾期任务
export async function POST(request: Request) {
  const supabase = await createClient()

  try {
    const today = new Date().toISOString().split('T')[0]

    // 1. 标记逾期任务
    const { data: overdueTasks, error: updateError } = await supabase
      .from('tasks')
      .update({ status: 'overdue' })
      .eq('status', 'pending')
      .lt('due_date', today)
      .select()

    if (updateError) {
      console.error('❌ 更新逾期任务失败:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    const count = overdueTasks?.length || 0
    console.log(`✅ 标记了 ${count} 个逾期任务`)

    return NextResponse.json({
      message: `成功标记 ${count} 个逾期任务`,
      count,
      overdue_tasks: overdueTasks
    })

  } catch (error: any) {
    console.error('❌ 检查逾期任务API错误:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
