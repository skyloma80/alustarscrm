import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { initializeCustomerDirectory, initializeProjectDirectory } from '@/lib/utils/business-directory-hooks'

/**
 * 自动初始化目录 API
 * 
 * 功能：
 * 1. 扫描所有客户，为没有目录的客户创建目录
 * 2. 扫描所有项目，为没有目录的项目创建目录
 * 
 * 使用场景：
 * - 首次部署文件系统时
 * - 定期检查确保所有客户/项目都有目录
 * - 手动触发目录初始化
 */

export async function POST() {
  try {
    const supabase = await createClient()
    
    const results = {
      customers: {
        total: 0,
        created: 0,
        errors: [] as string[]
      },
      projects: {
        total: 0,
        created: 0,
        errors: [] as string[]
      }
    }

    console.log('🔧 开始自动初始化目录...')

    // ========== 1. 初始化所有客户目录 ==========
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select('id, name')
      .order('name')

    if (customersError) {
      console.error('❌ 查询客户失败:', customersError)
      throw customersError
    }

    results.customers.total = customers?.length || 0
    console.log(`📋 找到 ${results.customers.total} 个客户`)

    // 为每个客户创建目录
    if (customers) {
      for (const customer of customers) {
        try {
          await initializeCustomerDirectory(customer.name)
          results.customers.created++
          console.log(`✅ 客户目录已创建: ${customer.name}`)
        } catch (error: any) {
          // 如果目录已存在，Supabase 会返回错误，这是正常的
          if (error.message?.includes('already exists') || error.statusCode === '42P07') {
            console.log(`ℹ️ 客户目录已存在: ${customer.name}`)
          } else {
            console.error(`❌ 创建客户目录失败 [${customer.name}]:`, error)
            results.customers.errors.push(`${customer.name}: ${error.message}`)
          }
        }
      }
    }

    // ========== 2. 初始化所有项目目录 ==========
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

    if (projectsError) {
      console.error('❌ 查询项目失败:', projectsError)
      throw projectsError
    }

    results.projects.total = projects?.length || 0
    console.log(`📋 找到 ${results.projects.total} 个项目`)

    // 为每个项目创建目录
    if (projects) {
      for (const project of projects) {
        try {
          const customerName = (project.customers as any).name
          await initializeProjectDirectory(customerName, project.name)
          results.projects.created++
          console.log(`✅ 项目目录已创建: ${customerName}/${project.name}`)
        } catch (error: any) {
          // 如果目录已存在，Supabase 会返回错误，这是正常的
          if (error.message?.includes('already exists') || error.statusCode === '42P07') {
            console.log(`ℹ️ 项目目录已存在: ${project.name}`)
          } else {
            const customerName = (project.customers as any)?.name || 'Unknown'
            console.error(`❌ 创建项目目录失败 [${customerName}/${project.name}]:`, error)
            results.projects.errors.push(`${customerName}/${project.name}: ${error.message}`)
          }
        }
      }
    }

    console.log('🎉 目录初始化完成!')
    console.log('📊 统计:', JSON.stringify(results, null, 2))

    return NextResponse.json({
      success: true,
      message: '目录初始化完成',
      results
    })

  } catch (error: any) {
    console.error('❌ 自动初始化失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || '初始化失败'
      },
      { status: 500 }
    )
  }
}

/**
 * GET 方法 - 检查需要初始化的客户和项目数量（不实际创建）
 */
export async function GET() {
  try {
    const supabase = await createClient()

    // 查询客户数量
    const { count: customerCount } = await supabase
      .from('customers')
      .select('*', { count: 'exact', head: true })

    // 查询项目数量
    const { count: projectCount } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })

    return NextResponse.json({
      customers: customerCount || 0,
      projects: projectCount || 0,
      message: '使用 POST 方法执行初始化'
    })

  } catch (error: any) {
    console.error('❌ 查询失败:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
