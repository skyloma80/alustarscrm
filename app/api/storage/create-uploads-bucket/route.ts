import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 手动创建 uploads bucket
 */
export async function POST() {
  try {
    const supabase = await createClient()
    
    // 方式 1: 通过 Storage API 创建（推荐）
    const { data: bucketData, error: bucketError } = await supabase
      .storage
      .createBucket('uploads', {
        public: true,
        fileSizeLimit: 52428800, // 50MB
        allowedMimeTypes: null
      })
    
    if (bucketError && !bucketError.message.includes('already exists')) {
      console.error('创建 bucket 失败:', bucketError)
      // 尝试方式 2: 通过 SQL 创建
      const { error: sqlError } = await supabase.rpc('create_uploads_bucket')
      
      if (sqlError) {
        return NextResponse.json(
          { 
            success: false, 
            error: bucketError.message,
            sqlError: sqlError.message 
          },
          { status: 500 }
        )
      }
    }

    // 检查是否创建成功
    const { data: buckets } = await supabase.storage.listBuckets()
    const uploadsExists = buckets?.some(b => b.id === 'uploads')

    return NextResponse.json({
      success: true,
      message: 'uploads bucket 已创建',
      buckets: buckets?.map(b => ({ id: b.id, name: b.name, public: b.public })),
      uploadsExists
    })

  } catch (error: any) {
    console.error('创建 bucket 失败:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
