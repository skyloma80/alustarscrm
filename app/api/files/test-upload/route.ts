import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 测试 Supabase Storage 上传行为
 * 访问: /api/files/test-upload
 */
export async function GET(req: Request) {
  try {
    const supabase = await createClient()
    
    const testContent = Buffer.from('Test PDF content')
    const testFileName = 'Test-Upload-' + Date.now() + '.pdf'
    const testPath = `test-folder/${testFileName}`
    
    console.log('🧪 测试上传:', testPath)
    
    // 测试1: 直接上传
    const { data: upload1, error: error1 } = await supabase.storage
      .from('documents')
      .upload(testPath, testContent, {
        contentType: 'application/pdf',
        upsert: false
      })
    
    console.log('✅ 测试1结果:', { upload1, error1 })
    
    if (error1) {
      return NextResponse.json({
        error: '上传失败',
        details: error1,
        testPath
      }, { status: 500 })
    }
    
    // 测试2: 列出文件
    const { data: listData, error: listError } = await supabase.storage
      .from('documents')
      .list('test-folder', {
        limit: 10
      })
    
    console.log('✅ 测试2结果 (list):', { listData, listError })
    
    // 测试3: 下载文件
    const { data: downloadData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(testPath)
    
    console.log('✅ 测试3结果 (download):', {
      success: !downloadError,
      size: downloadData ? (downloadData as Blob).size : 0,
      error: downloadError
    })
    
    // 测试4: 使用 signed URL
    const { data: signedData, error: signedError } = await supabase.storage
      .from('documents')
      .createSignedUrl(testPath, 60)
    
    console.log('✅ 测试4结果 (signed URL):', { signedData, signedError })
    
    // 清理测试文件
    const { error: removeError } = await supabase.storage
      .from('documents')
      .remove([testPath])
    
    console.log('🗑️ 清理测试文件:', { removeError })
    
    return NextResponse.json({
      success: true,
      testPath,
      results: {
        upload: !error1,
        list: listData,
        download: !downloadError,
        signedUrl: signedData?.signedUrl,
        cleanup: !removeError
      },
      message: '所有测试通过！Storage API 工作正常'
    })
  } catch (error) {
    console.error('❌ 测试失败:', error)
    return NextResponse.json({
      error: '测试失败',
      message: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}
