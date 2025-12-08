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
      return new NextResponse('文件不存在', { status: 404 })
    }
    
    // 3. 从 Storage 下载文件
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(file.path)
    
    if (downloadError) {
      console.error('Download error:', downloadError)
      return new NextResponse('下载失败', { status: 500 })
    }
    
    // 4. 记录下载日志（可选）
    await supabase.from('file_access_logs').insert({
      file_id: file.id,
      user_id: user.id,
      action: 'download',
      accessed_at: new Date().toISOString(),
    })
    
    // 5. 返回文件（强制下载）
    return new NextResponse(fileData, {
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(file.name)}"`,
      },
    })
  } catch (error) {
    console.error('File download error:', error)
    return new NextResponse('服务器错误', { status: 500 })
  }
}
