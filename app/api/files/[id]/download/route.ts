import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 下载文件（需要登录）
 * 永久URL，但需要认证
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    
    // 1. 验证用户登录状态
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return new NextResponse('请先登录', { status: 401 })
    }
    
    // 2. 查询文件信息
    const { data: file, error: fileError } = await supabase
      .from('files')
      .select('*')
      .eq('id', id)
      .single()
    
    if (fileError || !file) {
      console.error('❌ 文件不存在 (download):', {
        fileId: id,
        error: fileError,
        userId: user.id,
        timestamp: new Date().toISOString()
      })
      return new NextResponse('文件不存在', { status: 404 })
    }
    
    console.log('📋 数据库文件记录 (download):', {
      fileId: file.id,
      fileName: file.name,
      filePath: file.path,
      fileSize: file.size,
      fileType: file.type,
      scope: file.scope,
      refId: file.ref_id,
      documentType: file.document_type,
      createdBy: file.created_by,
      createdAt: file.created_at,
      tags: file.tags
    })
    
    // 3. 检查文件是否存在于 Storage
    const { data: listData, error: listError } = await supabase.storage
      .from('documents')
      .list(file.path.substring(0, file.path.lastIndexOf('/')), {
        limit: 1,
        search: file.name
      })
    
    console.log('🔍 Storage 文件存在性检查 (download):', {
      filePath: file.path,
      fileName: file.name,
      folderPath: file.path.substring(0, file.path.lastIndexOf('/')),
      listResult: listData,
      listError: listError,
      fileExists: listData && listData.length > 0
    })
    
    // 4. 从 Storage 下载文件（使用 Signed URL 方式）
    const storageUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/documents/${file.path}`
    
    console.log('📥 尝试下载文件 (download - 使用 Signed URL):', {
      fileId: file.id,
      fileName: file.name,
      filePath: file.path,
      storageUrl: storageUrl,
      fileSize: file.size,
      fileType: file.type,
      userId: user.id,
      userEmail: user.email,
      createdBy: file.created_by,
      createdAt: file.created_at
    })
    
    // 创建签名 URL（1小时有效期）
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from('documents')
      .createSignedUrl(file.path, 3600)
    
    if (signedUrlError || !signedUrlData) {
      console.error('❌ 创建 Signed URL 失败 (download):', {
        error: signedUrlError,
        message: signedUrlError?.message,
        fileId: file.id,
        filePath: file.path,
        timestamp: new Date().toISOString()
      })
      return new NextResponse('创建下载链接失败', { status: 500 })
    }
    
    console.log('✅ Signed URL 创建成功:', signedUrlData.signedUrl)
    
    // 使用 fetch 下载文件
    let fileData: Blob | null = null
    let downloadError: Error | null = null
    
    try {
      const response = await fetch(signedUrlData.signedUrl)
      
      if (!response.ok) {
        throw new Error(`Fetch 失败: ${response.status} ${response.statusText}`)
      }
      
      fileData = await response.blob()
      console.log('✅ Fetch 下载成功:', {
        blobSize: fileData.size,
        blobType: fileData.type
      })
    } catch (error) {
      downloadError = error instanceof Error ? error : new Error(String(error))
    }
    
    if (downloadError || !fileData) {
      console.error('❌ 下载失败 (download):', {
        error: downloadError,
        message: downloadError?.message,
        storageUrl: storageUrl,
        signedUrl: signedUrlData.signedUrl,
        fileId: file.id,
        fileName: file.name,
        filePath: file.path,
        fileSize: file.size,
        fileType: file.type,
        userId: user.id,
        userEmail: user.email,
        timestamp: new Date().toISOString()
      })
      return new NextResponse(`下载失败: ${downloadError?.message || '未知错误'}`, { status: 500 })
    }
    
    // 获取文件数据详情
    const fileBlob = fileData as Blob
    const blobType = fileBlob.type
    const blobSize = fileBlob.size
    
    console.log('✅ 文件下载成功 (download):', {
      fileName: file.name,
      fileId: file.id,
      filePath: file.path,
      storageUrl: storageUrl,
      dbFileType: file.type,
      dbFileSize: file.size,
      blobType: blobType,
      blobSize: blobSize,
      blobSizeMatch: file.size === blobSize,
      userId: user.id,
      timestamp: new Date().toISOString()
    })
    
    // 5. 记录下载日志（可选）
    try {
      await supabase.from('file_access_logs').insert({
        file_id: file.id,
        user_id: user.id,
        action: 'download',
        accessed_at: new Date().toISOString(),
      })
    } catch (logError) {
      console.warn('⚠️ 记录下载日志失败（不影响下载）:', logError)
    }
    
    // 6. 返回文件（强制下载）
    const responseHeaders = {
      'Content-Type': file.type || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(file.name)}"`,
      'Content-Length': blobSize.toString(),
    }
    
    console.log('📤 返回响应 headers (download):', {
      fileName: file.name,
      fileId: file.id,
      filePath: file.path,
      storageUrl: storageUrl,
      headers: responseHeaders,
      blobSize: blobSize,
      timestamp: new Date().toISOString()
    })
    
    return new NextResponse(fileData, {
      headers: responseHeaders,
    })
  } catch (error) {
    console.error('File download error:', error)
    return new NextResponse('服务器错误', { status: 500 })
  }
}
