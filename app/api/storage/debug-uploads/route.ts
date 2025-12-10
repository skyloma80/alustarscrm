import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 调试 uploads bucket 状态
 */
export async function GET() {
  try {
    const supabase = await createClient()
    
    const results: any = {
      buckets: [],
      uploads_exists: false,
      uploads_files: [],
      customers: [],
      error: null
    }

    // 1. 检查所有 buckets
    const { data: buckets, error: bucketsError } = await supabase
      .storage
      .listBuckets()
    
    if (bucketsError) {
      results.error = bucketsError.message
      return NextResponse.json(results, { status: 500 })
    }
    
    results.buckets = buckets?.map(b => ({ id: b.id, name: b.name, public: b.public })) || []
    results.uploads_exists = buckets?.some(b => b.id === 'uploads') || false

    // 2. 检查 uploads bucket 内容
    if (results.uploads_exists) {
      const { data: files, error: filesError } = await supabase
        .storage
        .from('uploads')
        .list('', { limit: 100 })
      
      if (!filesError && files) {
        results.uploads_files = files.map(f => ({
          name: f.name,
          id: f.id,
          is_folder: f.id === null
        }))
      }
    }

    // 3. 检查客户数据
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select('id, name')
      .limit(10)
    
    if (!customersError && customers) {
      results.customers = customers
    }

    return NextResponse.json(results, { status: 200 })

  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
