import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * 查询业务文档
 * GET /api/documents/query
 * 
 * 查询参数：
 * - documentType?: string        // 文档类型筛选
 * - customerId?: string          // 客户ID筛选
 * - customerName?: string        // 客户名称筛选（模糊匹配）
 * - projectId?: string           // 项目ID筛选
 * - projectName?: string         // 项目名称筛选
 * - orderId?: string             // 订单ID筛选
 * - orderNumber?: string         // 订单号筛选
 * - quotationId?: string         // 报价单ID筛选
 * - quotationNumber?: string     // 报价单号筛选
 * - path?: string                // 直接按路径查询
 * - filename?: string            // 文件名筛选（模糊匹配）
 * - startDate?: string           // 开始日期（ISO格式）
 * - endDate?: string             // 结束日期（ISO格式）
 * - limit?: number               // 返回数量限制（默认50）
 * - offset?: number              // 分页偏移（默认0）
 * 
 * 返回格式：
 * {
 *   success: true,
 *   data: {
 *     files: [...],
 *     total: number,
 *     page: number,
 *     pageSize: number
 *   }
 * }
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    
    // 获取查询参数
    const documentType = searchParams.get('documentType')
    const customerId = searchParams.get('customerId')
    const customerName = searchParams.get('customerName')
    const projectId = searchParams.get('projectId')
    const projectName = searchParams.get('projectName')
    const orderId = searchParams.get('orderId')
    const orderNumber = searchParams.get('orderNumber')
    const quotationId = searchParams.get('quotationId')
    const quotationNumber = searchParams.get('quotationNumber')
    const path = searchParams.get('path')
    const filename = searchParams.get('filename')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // 构建存储路径前缀
    let searchPath = ''
    
    if (path) {
      // 直接使用指定路径
      searchPath = path
    } else {
      // 根据参数构建路径
      const pathParts: string[] = []
      
      if (customerName) {
        pathParts.push(encodeDirectoryName(customerName))
      }
      
      if (projectName) {
        pathParts.push(encodeDirectoryName(projectName))
      }
      
      if (documentType) {
        pathParts.push(documentType)
      }
      
      searchPath = pathParts.join('/')
    }

    console.log('🔍 查询文档:', {
      searchPath,
      documentType,
      customerName,
      projectName,
      orderId,
      quotationId
    })

    // 从 Supabase Storage 查询文件列表
    const { data: storageFiles, error: storageError } = await supabase.storage
      .from('documents')
      .list(searchPath, {
        limit: 1000, // 先获取所有文件
        sortBy: { column: 'created_at', order: 'desc' }
      })

    if (storageError) {
      console.error('Storage query error:', storageError)
      return NextResponse.json({ 
        error: '查询失败', 
        details: storageError.message 
      }, { status: 500 })
    }

    // 过滤文件（排除文件夹）
    let files = (storageFiles || []).filter(item => item.id !== null)

    // 如果有文件名筛选
    if (filename) {
      const lowerFilename = filename.toLowerCase()
      files = files.filter(file => {
        const originalName = decodeFileName(file.name)
        return originalName.toLowerCase().includes(lowerFilename)
      })
    }

    // 如果有日期筛选
    if (startDate || endDate) {
      files = files.filter(file => {
        const fileDate = new Date(file.created_at)
        if (startDate && fileDate < new Date(startDate)) return false
        if (endDate && fileDate > new Date(endDate)) return false
        return true
      })
    }

    // 分页
    const total = files.length
    const paginatedFiles = files.slice(offset, offset + limit)

    // 构建返回数据
    const filesData = await Promise.all(
      paginatedFiles.map(async (file) => {
        const fullPath = searchPath ? `${searchPath}/${file.name}` : file.name
        
        // 获取签名URL（用于下载）
        const { data: urlData } = await supabase.storage
          .from('documents')
          .createSignedUrl(fullPath, 3600) // 1小时有效期

        // 解码文件名
        const originalFilename = extractOriginalName(file.name)
        
        return {
          id: file.id,
          name: file.name,
          originalFilename,
          path: fullPath,
          size: file.metadata?.size || 0,
          type: file.metadata?.mimetype || '',
          createdAt: file.created_at,
          updatedAt: file.updated_at,
          downloadUrl: urlData?.signedUrl || '',
          // 从路径中提取信息
          pathInfo: parsePathInfo(fullPath)
        }
      })
    )

    return NextResponse.json({
      success: true,
      data: {
        files: filesData,
        total,
        page: Math.floor(offset / limit) + 1,
        pageSize: limit,
        hasMore: offset + limit < total
      }
    })

  } catch (error) {
    console.error('Query documents error:', error)
    return NextResponse.json({ 
      error: '查询失败', 
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

/**
 * 编码目录名
 */
function encodeDirectoryName(name: string): string {
  try {
    return btoa(unescape(encodeURIComponent(name)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
  } catch (e) {
    return name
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
    depth: parts.length
  }
}
