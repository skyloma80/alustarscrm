import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// POST /api/tasks/auto-generate - 自动生成任务
// 根据触发事件和模板自动创建任务
export async function POST(request: Request) {
  const supabase = await createClient()

  try {
    const body = await request.json()
    const {
      trigger_event,  // 触发事件：order_status_change, payment_due_soon等
      ref_type,       // 关联类型：order, purchase_order, project等
      ref_id,         // 关联ID
      ref_number,     // 关联编号
      context = {}    // 上下文数据（用于填充模板变量）
    } = body

    console.log(`📝 自动生成任务: ${trigger_event} for ${ref_type} ${ref_number}`)

    // 1. 查找匹配的任务模板
    const { data: templates, error: templateError } = await supabase
      .from('task_templates')
      .select('*')
      .eq('trigger_event', trigger_event)
      .eq('is_active', true)

    if (templateError) {
      console.error('❌ 查询任务模板失败:', templateError)
      return NextResponse.json({ error: templateError.message }, { status: 500 })
    }

    if (!templates || templates.length === 0) {
      console.log(`⚠️ 未找到触发事件 ${trigger_event} 的任务模板`)
      return NextResponse.json({ 
        message: '未找到匹配的任务模板',
        created: 0 
      })
    }

    // 2. 根据模板创建任务
    const createdTasks = []
    
    for (const template of templates) {
      // 检查是否已存在相同的自动生成任务（避免重复）
      const { data: existingTasks } = await supabase
        .from('tasks')
        .select('id')
        .eq('ref_type', ref_type)
        .eq('ref_id', ref_id)
        .eq('generation_rule', trigger_event)
        .eq('auto_generated', true)
        .in('status', ['pending', 'in_progress'])

      if (existingTasks && existingTasks.length > 0) {
        console.log(`⚠️ 任务已存在，跳过: ${template.name}`)
        continue
      }

      // 填充模板变量
      const title = replaceTemplateVariables(template.title_template, context)
      const description = template.description_template 
        ? replaceTemplateVariables(template.description_template, context)
        : null

      // 计算到期日期
      const due_date = template.due_days !== null
        ? new Date(Date.now() + template.due_days * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        : null

      // 生成跳转URL
      const action_url = generateActionUrl(ref_type, ref_id)

      // 创建任务
      const { data: task, error: createError } = await supabase
        .from('tasks')
        .insert({
          title,
          description,
          task_type: template.task_type,
          priority: template.priority,
          status: 'pending',
          ref_type,
          ref_id,
          ref_number,
          action_url,
          due_date,
          auto_generated: true,
          generation_rule: trigger_event
        })
        .select()
        .single()

      if (createError) {
        console.error(`❌ 创建任务失败 [${template.name}]:`, createError)
        continue
      }

      console.log(`✅ 任务创建成功: ${task.title}`)
      createdTasks.push(task)
    }

    return NextResponse.json({
      message: `成功创建 ${createdTasks.length} 个任务`,
      created: createdTasks.length,
      tasks: createdTasks
    })

  } catch (error: any) {
    console.error('❌ 自动生成任务API错误:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// 辅助函数：替换模板变量
function replaceTemplateVariables(template: string, context: any): string {
  let result = template
  
  // 替换所有 {variable} 格式的变量
  Object.keys(context).forEach(key => {
    const placeholder = `{${key}}`
    result = result.replace(new RegExp(placeholder, 'g'), context[key] || '')
  })
  
  return result
}

// 辅助函数：生成跳转URL
function generateActionUrl(refType: string, refId: string): string {
  const urlMap: { [key: string]: string } = {
    'order': `/orders/${refId}`,
    'purchase_order': `/purchase-orders/${refId}`,
    'project': `/projects/${refId}`,
    'quotation': `/quotations/${refId}`,
    'rfq': `/rfqs/${refId}`,
    'invoice': `/invoices/${refId}`,
    'shipment': `/shipments/${refId}`
  }
  
  return urlMap[refType] || '#'
}
