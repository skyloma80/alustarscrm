import { createClient as createServiceClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

/**
 * 检查 Storage Bucket 配置
 */
export async function GET(req: Request) {
  try {
    const serviceClient = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    
    // 1. 获取 bucket 信息
    const { data: buckets, error: bucketsError } = await serviceClient.storage.listBuckets()
    
    console.log('📦 所有 Buckets:', buckets)
    
    const documentsBucket = buckets?.find(b => b.name === 'documents')
    
    if (!documentsBucket) {
      return NextResponse.json({
        error: 'documents bucket 不存在',
        allBuckets: buckets
      }, { status: 404 })
    }
    
    console.log('📦 documents bucket 配置:', documentsBucket)
    
    // 2. 尝试直接读取文件内容（使用 createSignedUrl）
    const testFilePath = 'EEG/456/quotations/QUO-2025-00002/Quotation-QUO-2025-00002-en.pdf'
    
    const { data: signedUrlData, error: signedUrlError } = await serviceClient.storage
      .from('documents')
      .createSignedUrl(testFilePath, 60) // 60秒有效期
    
    console.log('🔗 Signed URL 结果:', { signedUrlData, signedUrlError })
    
    // 3. 尝试使用公开 URL（如果 bucket 是 public）
    const { data: publicUrlData } = serviceClient.storage
      .from('documents')
      .getPublicUrl(testFilePath)
    
    console.log('🔗 Public URL:', publicUrlData.publicUrl)
    
    return NextResponse.json({
      bucket: documentsBucket,
      testFile: {
        path: testFilePath,
        signedUrl: signedUrlData?.signedUrl || null,
        signedUrlError: signedUrlError,
        publicUrl: publicUrlData.publicUrl
      },
      suggestions: [
        signedUrlData?.signedUrl && '✅ 可以尝试使用 Signed URL 访问文件',
        documentsBucket.public && '✅ Bucket 是公开的，可以使用 Public URL',
        !documentsBucket.public && '⚠️ Bucket 不是公开的，需要使用 Signed URL'
      ].filter(Boolean)
    })
  } catch (error) {
    console.error('❌ 检查 bucket 失败:', error)
    return NextResponse.json({
      error: '检查失败',
      message: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}
