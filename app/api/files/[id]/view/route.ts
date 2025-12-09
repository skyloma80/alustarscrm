import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 获取文件（需要登录）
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
      return new NextResponse('文件不存在', { status: 404 })
    }
    
    // 3. 权限检查（可选：根据你的业务逻辑）
    // 例如：检查用户是否有权限访问该文件所属的项目
    // if (file.project_id) {
    //   const { data: project } = await supabase
    //     .from('projects')
    //     .select('customer_id')
    //     .eq('id', file.project_id)
    //     .single()
    //   
    //   // 检查用户权限...
    // }
    
    // 3. 从 Storage 下载文件
    console.log('📥 尝试下载文件:', {
      fileId: file.id,
      fileName: file.name,
      filePath: file.path,
      userId: user.id,
      userEmail: user.email,
      createdBy: file.created_by
    })
    
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(file.path)
    
    if (downloadError) {
      console.error('❌ 下载失败:', {
        error: downloadError,
        message: downloadError.message,
        fileId: file.id,
        filePath: file.path,
        userId: user.id
      })
      return new NextResponse(`下载失败: ${downloadError.message}`, { status: 500 })
    }
    
    console.log('✅ 文件下载成功:', file.name)
    
    // 4. 记录下载日志（可选，失败不影响下载）
    try {
      await supabase.from('file_access_logs').insert({
        file_id: file.id,
        user_id: user.id,
        action: 'view',
        accessed_at: new Date().toISOString(),
      })
    } catch (logError) {
      console.warn('⚠️ 记录访问日志失败（不影响下载）:', logError)
    }
    
    // 6. 返回文件
    // 确定正确的 Content-Type
    let contentType = file.type || 'application/octet-stream'
    
    // 如果 type 不存在，根据文件扩展名推断
    if (!file.type || file.type === 'application/octet-stream') {
      const ext = file.name.split('.').pop()?.toLowerCase()
      const typeMap: { [key: string]: string } = {
        'pdf': 'application/pdf',
        'png': 'image/png',
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'gif': 'image/gif',
        'svg': 'image/svg+xml',
        'webp': 'image/webp',
        'txt': 'text/plain',
        'html': 'text/html',
        'json': 'application/json',
      }
      if (ext && typeMap[ext]) {
        contentType = typeMap[ext]
      }
    }
    
    return new NextResponse(fileData, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': 'inline',  // 不设置 filename，让浏览器决定
        'Cache-Control': 'private, max-age=3600',
      },
    })
  } catch (error) {
    console.error('File view error:', error)
    return new NextResponse('服务器错误', { status: 500 })
  }
}
