import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 自动设置：创建 uploads bucket + 初始化目录
 */
export async function POST() {
  try {
    const supabase = await createClient()
    const results: any = {
      step1_create_bucket: { success: false },
      step2_check_customers: { success: false, count: 0 },
      step3_init_directories: { success: false },
      step4_verify: { success: false }
    }

    // ============================================
    // 步骤 1: 创建 uploads bucket
    // ============================================
    console.log('📦 步骤 1: 创建 uploads bucket...')
    
    const { data: existingBuckets } = await supabase.storage.listBuckets()
    const uploadsExists = existingBuckets?.some(b => b.id === 'uploads')
    
    if (!uploadsExists) {
      const { error: bucketError } = await supabase
        .storage
        .createBucket('uploads', {
          public: true,
          fileSizeLimit: 52428800, // 50MB
        })
      
      if (bucketError && !bucketError.message.includes('already exists')) {
        results.step1_create_bucket.error = bucketError.message
        return NextResponse.json(results, { status: 500 })
      }
    }
    
    results.step1_create_bucket.success = true
    results.step1_create_bucket.message = uploadsExists ? 'Bucket 已存在' : 'Bucket 创建成功'

    // ============================================
    // 步骤 2: 检查客户数据
    // ============================================
    console.log('👥 步骤 2: 检查客户数据...')
    
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select('id, name')
      .order('name')
    
    if (customersError) {
      results.step2_check_customers.error = customersError.message
      return NextResponse.json(results, { status: 500 })
    }
    
    results.step2_check_customers.success = true
    results.step2_check_customers.count = customers?.length || 0
    results.step2_check_customers.customers = customers?.slice(0, 5).map(c => c.name) || []

    // ============================================
    // 步骤 3: 初始化客户目录
    // ============================================
    console.log('📁 步骤 3: 初始化客户和项目目录...')
    
    if (!customers || customers.length === 0) {
      results.step3_init_directories.success = true
      results.step3_init_directories.message = '没有客户数据，跳过初始化'
    } else {
      // 调用初始化 API
      try {
        const initResponse = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace('54321', '3000') || 'http://localhost:3000'}/api/storage/auto-init-directories`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        })
        
        const initResult = await initResponse.json()
        
        results.step3_init_directories.success = initResult.success
        results.step3_init_directories.customers = initResult.customers
        results.step3_init_directories.projects = initResult.projects
      } catch (error: any) {
        // 如果无法调用 API，直接在这里初始化
        const { initializeCustomerDirectory } = await import('@/lib/utils/business-directory-hooks')
        
        let successCount = 0
        for (const customer of customers.slice(0, 10)) { // 限制前10个，避免超时
          const success = await initializeCustomerDirectory(customer.name)
          if (success) successCount++
        }
        
        results.step3_init_directories.success = true
        results.step3_init_directories.message = `已初始化 ${successCount}/${Math.min(customers.length, 10)} 个客户目录`
      }
    }

    // ============================================
    // 步骤 4: 验证设置
    // ============================================
    console.log('✅ 步骤 4: 验证设置...')
    
    const { data: files } = await supabase
      .storage
      .from('uploads')
      .list('', { limit: 100 })
    
    results.step4_verify.success = true
    results.step4_verify.filesCount = files?.length || 0
    results.step4_verify.folders = files?.filter(f => f.id === null).map(f => f.name) || []
    
    return NextResponse.json({
      success: true,
      message: '✅ 自动设置完成！',
      results
    })

  } catch (error: any) {
    console.error('自动设置失败:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        stack: error.stack 
      },
      { status: 500 }
    )
  }
}
