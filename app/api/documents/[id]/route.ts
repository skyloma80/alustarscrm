import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * 获取单个文档信息
 * GET /api/documents/[id]
 * 
 * 参数：
 * - id: 文件路径（URL编码）
 * 
 * 或查询参数：
 * - path: 文件完整路径
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    // 获取文件路径（支持两种方式）
    const filePath = params.id 
      ? decodeURIComponent(params.id)
      : request.nextUrl.searchParams.get('path')

    if (!filePath) {
      return NextResponse.json({ error: '缺少文件路径' }, { status: 400 })
    }

    console.log('📄 获取文档信息:', filePath)

    // 检查文件是否存在
    const { data: fileData, error: fileError } = await supabase.storage
      .from('documents')
      .list(filePath.split('/').slice(0, -1).join('/'), {
        search: filePath.split('/').pop()
      })

    if (fileError || !fileData || fileData.length === 0) {
      return NextResponse.json({ error: '文件不存在' }, { status: 404 })
    }

    const file = fileData[0]

    // 生成下载URL（签名URL，1小时有效）
    const { data: downloadData, error: downloadError } = await supabase.storage
      .from('documents')
      .createSignedUrl(filePath, 3600)

    if (downloadError) {
      console.error('Generate URL error:', downloadError)
    }

    // 获取公开URL
    const { data: publicUrlData } = supabase.storage
      .from('documents')
      .getPublicUrl(filePath)

    // 解码文件名
    const originalFilename = extractOriginalName(file.name)

    return NextResponse.json({
      success: true,
      data: {
        id: file.id,
        name: file.name,
        originalFilename,
        path: filePath,
        size: file.metadata?.size || 0,
        type: file.metadata?.mimetype || '',
        createdAt: file.created_at,
        updatedAt: file.updated_at,
        downloadUrl: downloadData?.signedUrl || '',
        publicUrl: publicUrlData.publicUrl,
        pathInfo: parsePathInfo(filePath)
      }
    })

  } catch (error) {
    console.error('Get document error:', error)
    return NextResponse.json({ 
      error: '获取文档失败', 
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

/**
 * 删除文档
 * DELETE /api/documents/[id]
 * 
 * 参数：
 * - id: 文件路径（URL编码）
 * 
 * 或请求体：
 * { path: string }
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    // 获取文件路径
    let filePath = params.id ? decodeURIComponent(params.id) : null
    
    if (!filePath) {
      const body = await request.json()
      filePath = body.path
    }

    if (!filePath) {
      return NextResponse.json({ error: '缺少文件路径' }, { status: 400 })
    }

    console.log('🗑️ 删除文档:', filePath)

    // 删除文件
    const { error: deleteError } = await supabase.storage
      .from('documents')
      .remove([filePath])

    if (deleteError) {
      console.error('Delete error:', deleteError)
      return NextResponse.json({ 
        error: '删除失败', 
        details: deleteError.message 
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: '文档已删除'
    })

  } catch (error) {
    console.error('Delete document error:', error)
    return NextResponse.json({ 
      error: '删除失败', 
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

/**
 * 解码文件名
 */
function decodeFileName(encoded: string): string {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    return encoded
  }
}

/**
 * 从存储文件名中提取原始文件名
 */
function extractOriginalName(storageName: string): string {
  const fileName = storageName.split('/').pop() || storageName
  const parts = fileName.split('_')
  
  if (parts.length >= 3) {
    const ext = fileName.split('.').pop()
    const encodedPart = parts.slice(2).join('_').replace(`.${ext}`, '')
    const decodedName = decodeFileName(encodedPart)
    return ext && ext !== encodedPart ? `${decodedName}.${ext}` : decodedName
  }
  
  return fileName
}

/**
 * 解析路径信息
 */
function parsePathInfo(path: string) {
  const parts = path.split('/')
  
  return {
    fullPath: path,
    segments: parts.map(part => ({
      encoded: part,
      decoded: decodeFileName(part)
    })),
    depth: parts.length,
    directory: parts.slice(0, -1).join('/'),
    filename: parts[parts.length - 1]
  }
}
