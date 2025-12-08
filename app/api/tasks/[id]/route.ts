import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/tasks/[id] - 获取单个任务
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { id } = await context.params

  try {
    const { data: task, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      console.error('❌ 获取任务失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!task) {
      return NextResponse.json({ error: '任务不存在' }, { status: 404 })
    }

    return NextResponse.json(task)
  } catch (error: any) {
    console.error('❌ 获取任务API错误:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PATCH /api/tasks/[id] - 更新任务
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { id } = await context.params

  try {
    const body = await request.json()
    const {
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
      notes
    } = body

    // 构建更新对象
    const updates: any = {}
    if (title !== undefined) updates.title = title
    if (description !== undefined) updates.description = description
    if (task_type !== undefined) updates.task_type = task_type
    if (priority !== undefined) updates.priority = priority
    if (status !== undefined) {
      updates.status = status
      // 如果标记为完成，记录完成时间
      if (status === 'completed') {
        updates.completed_at = new Date().toISOString()
      }
    }
    if (ref_type !== undefined) updates.ref_type = ref_type
    if (ref_id !== undefined) updates.ref_id = ref_id
    if (ref_number !== undefined) updates.ref_number = ref_number
    if (action_url !== undefined) updates.action_url = action_url
    if (due_date !== undefined) updates.due_date = due_date
    if (assigned_to !== undefined) updates.assigned_to = assigned_to
    if (notes !== undefined) updates.notes = notes

    // 更新任务
    const { data: task, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('❌ 更新任务失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log('✅ 任务更新成功:', task.id)
    return NextResponse.json(task)
  } catch (error: any) {
    console.error('❌ 更新任务API错误:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/tasks/[id] - 删除任务
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { id } = await context.params

  try {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('❌ 删除任务失败:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log('✅ 任务删除成功:', id)
    return NextResponse.json({ message: '任务已删除' })
  } catch (error: any) {
    console.error('❌ 删除任务API错误:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
