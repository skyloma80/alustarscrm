import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 测试：查询所有客户和项目
 */
export async function GET() {
  try {
    const supabase = await createClient()
    
    // 查询客户
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select('id, name')
      .order('name')
      .limit(10)

    if (customersError) throw customersError

    // 查询项目
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .select(`
        id,
        name,
        customers!inner (
          name
        )
      `)
      .order('name')
      .limit(10)

    if (projectsError) throw projectsError

    return NextResponse.json({
      customers: customers || [],
      projects: projects || [],
      counts: {
        customers: customers?.length || 0,
        projects: projects?.length || 0
      }
    })

  } catch (error: any) {
    console.error('查询失败:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
