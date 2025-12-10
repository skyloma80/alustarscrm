import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * 保存业务文档到网盘
 * POST /api/documents/save
 * 
 * 请求参数：
 * {
 *   file: File,                    // 文件对象
 *   documentType: string,          // 文档类型：pi, ci, packing_list, bill_of_lading, etc.
 *   customerId?: string,           // 客户ID（可选，用于组织目录）
 *   customerName?: string,         // 客户名称（可选，用于组织目录）
 *   projectId?: string,            // 项目ID（可选）
 *   projectName?: string,          // 项目名称（可选）
 *   orderId?: string,              // 订单ID（可选）
 *   orderNumber?: string,          // 订单号（可选）
 *   quotationId?: string,          // 报价单ID（可选）
 *   quotationNumber?: string,      // 报价单号（可选）
 *   customPath?: string,           // 自定义路径（可选，优先级最高）
 *   metadata?: Record<string,any>  // 额外元数据（可选）
 * }
 * 
 * 目录结构规范：
 * - customPath: 使用自定义路径
 * - customerName/projectName/documentType/filename
 * - customerName/documentType/filename
 * - documentType/filename
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    // 解析 FormData
    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json({ error: '缺少文件' }, { status: 400 })
    }

    // 获取参数
    const documentType = formData.get('documentType') as string
    const customerId = formData.get('customerId') as string | null
    const customerName = formData.get('customerName') as string | null
    const projectId = formData.get('projectId') as string | null
    const projectName = formData.get('projectName') as string | null
    const orderId = formData.get('orderId') as string | null
    const orderNumber = formData.get('orderNumber') as string | null
    const quotationId = formData.get('quotationId') as string | null
    const quotationNumber = formData.get('quotationNumber') as string | null
    const customPath = formData.get('customPath') as string | null
    const metadataStr = formData.get('metadata') as string | null
    
    if (!documentType) {
      return NextResponse.json({ error: '缺少文档类型' }, { status: 400 })
    }

    // 构建存储路径
    let storagePath: string
    
    if (customPath) {
      // 使用自定义路径（优先级最高）
      storagePath = customPath
    } else {
      // 自动构建路径
      const pathParts: string[] = []
      
      // 客户目录
      if (customerName) {
        pathParts.push(encodeDirectoryName(customerName))
      }
      
      // 项目目录
      if (projectName) {
        pathParts.push(encodeDirectoryName(projectName))
      }
      
      // 文档类型目录
      pathParts.push(documentType)
      
      storagePath = pathParts.join('/')
    }

    // 生成唯一文件名：时间戳_编码后的原始文件名
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0].replace('T', '_')
    const encodedFileName = encodeFileName(file.name)
    const fileExt = file.name.split('.').pop()
    const uniqueFileName = `${timestamp}_${encodedFileName}${fileExt ? `.${fileExt}` : ''}`
    
    const fullPath = `${storagePath}/${uniqueFileName}`

    // 上传文件到 Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(fullPath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json({ 
        error: '文件上传失败', 
        details: uploadError.message 
      }, { status: 500 })
    }

    // 获取公开URL（如果需要）
    const { data: urlData } = supabase.storage
      .from('documents')
      .getPublicUrl(fullPath)

    // 记录文件元数据到数据库（可选）
    const metadata = metadataStr ? JSON.parse(metadataStr) : {}
    
    const fileRecord = {
      id: crypto.randomUUID(),
      storage_path: fullPath,
      original_filename: file.name,
      file_size: file.size,
      file_type: file.type,
      document_type: documentType,
      customer_id: customerId,
      customer_name: customerName,
      project_id: projectId,
      project_name: projectName,
      order_id: orderId,
      order_number: orderNumber,
      quotation_id: quotationId,
      quotation_number: quotationNumber,
      uploaded_by: user.id,
      uploaded_at: new Date().toISOString(),
      metadata,
      public_url: urlData.publicUrl
    }

    // 这里可以选择是否将文件记录保存到数据库
    // await supabase.from('document_files').insert(fileRecord)

    console.log('✅ 文件保存成功:', {
      path: fullPath,
      originalName: file.name,
      size: file.size
    })

    return NextResponse.json({
      success: true,
      data: {
        id: fileRecord.id,
        path: fullPath,
        originalFilename: file.name,
        size: file.size,
        type: file.type,
        documentType,
        publicUrl: urlData.publicUrl,
        uploadedAt: fileRecord.uploaded_at
      }
    })

  } catch (error) {
    console.error('Save document error:', error)
    return NextResponse.json({ 
      error: '保存文件失败', 
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

/**
 * 编码文件名（Base64）
 */
function encodeFileName(name: string): string {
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
 * 编码目录名（Base64）
 */
function encodeDirectoryName(name: string): string {
  return encodeFileName(name)
}
