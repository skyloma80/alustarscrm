import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/tasks - 获取任务列表
export async function GET(request: Request) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  
  const status = searchParams.get('status')
  const priority = searchParams.get('priority')
  const assignedTo = searchParams.get('assigned_to')
  const refType = searchParams.get('ref_type')
  const limit = parseInt(searchParams.get('limit') || '50')
  const offset = parseInt(searchParams.get('offset') || '0')

  try {
    let query = supabase
      .from('tasks')
      .select('*', { count: 'exact' })
      .order('due_date', { ascending: true, nullsFirst: false })
      .order('priority', { ascending: false })
      .range(offset, offset + limit - 1)

    // 筛选条件
    if (status) {
      query = query.eq('status', status)
    }
    if (priority) {
      query = query.eq('priority', priority)
    }
    if (assignedTo) {
      query = query.eq('assigned_to', assignedTo)
    }
    if (refType) {
      query = query.eq('ref_type', refType)
    }

    const { data: tasks, error, count } = await query

    if (error) {
      console.error('❌ 获取任务列表失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      tasks,
      total: count,
      limit,
      offset
    })
  } catch (error: any) {
    console.error('❌ 任务API错误:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/tasks - 创建任务
export async function POST(request: Request) {
  const supabase = await createClient()

  try {
    const body = await request.json()
    const {
      title,
      description,
      task_type,
      priority = 'medium',
      status = 'pending',
      ref_type,
      ref_id,
      ref_number,
      action_url,
      due_date,
      assigned_to,
      auto_generated = false,
      generation_rule,
      notes
    } = body

    // 验证必填字段
    if (!title || !task_type) {
      return NextResponse.json(
        { error: '标题和任务类型为必填项' },
        { status: 400 }
      )
    }

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()

    // 插入任务
    const { data: task, error } = await supabase
      .from('tasks')
      .insert({
        title,
        description,
        task_type,
        priority,
        status,
        ref_type,
        ref_id,
        ref_number,
        action_url,
        due_date,
        assigned_to,
        auto_generated,
        generation_rule,
        notes,
        created_by: user?.id
      })
      .select()
      .single()

    if (error) {
      console.error('❌ 创建任务失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log('✅ 任务创建成功:', task.id)
    return NextResponse.json(task)
  } catch (error: any) {
    console.error('❌ 创建任务API错误:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
