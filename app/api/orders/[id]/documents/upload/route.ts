import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { generateFilePathFromDB } from '@/lib/utils/file-paths'

// POST /api/orders/[id]/documents/upload - 上传订单文档
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id: orderId } = await params
    
    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()
    
    // 解析表单数据
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const documentType = formData.get('document_type') as string
    
    if (!files || files.length === 0) {
      return NextResponse.json({ error: '没有文件上传' }, { status: 400 })
    }

    if (!documentType) {
      return NextResponse.json({ error: '缺少文档类型' }, { status: 400 })
    }

    // 获取订单信息以构建路径
    const { data: orderInfo } = await supabase
      .from('orders')
      .select(`
        order_number,
        project_id,
        projects!inner(
          name,
          customer_name
        )
      `)
      .eq('id', orderId)
      .single()
    
    if (!orderInfo || !orderInfo.projects) {
      return NextResponse.json({ error: '订单信息不存在' }, { status: 404 })
    }
    
    const project = orderInfo.projects as any
    const customerName = project.customer_name || 'Unknown'
    const projectName = project.name
    const orderNumber = orderInfo.order_number
    
    // Base64 编码函数
    const encodeFileName = (name: string): string => {
      try {
        return btoa(unescape(encodeURIComponent(name)))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=/g, '')
      } catch (e) {
        return name
      }
    }
    
    const uploadedFileIds: string[] = []

    console.log('📁 开始处理文档上传，共', files.length, '个文件，文档类型:', documentType)

    for (const file of files) {
      try {
        // 验证文件大小（最大 50MB）
        if (file.size > 50 * 1024 * 1024) {
          console.warn(`⚠️ 文件 ${file.name} 超过 50MB，跳过`)
          continue
        }

        // 验证文件类型
        const allowedTypes = [
          'image/jpeg', 'image/png', 'image/jpg', 'image/webp',
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'text/plain'
        ]
        if (!allowedTypes.includes(file.type)) {
          console.warn(`⚠️ 文件 ${file.name} 格式不支持，跳过`)
          continue
        }

        // 生成文件名（添加时间戳避免冲突）
        const timestamp = Date.now()
        const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
        const fileName = `${documentType}-${timestamp}-${cleanFileName}`

        console.log('📋 生成文件路径...', { orderId, fileName, documentType })

        // 使用统一的路径生成函数
        const { path: filePath, error: pathError } = await generateFilePathFromDB({
          scope: 'order',
          refId: orderId,
          category: documentType as any,
          fileName: fileName,
          supabase: supabase
        })

        if (pathError || !filePath) {
          console.error('❌ 路径生成失败:', pathError)
          continue
        }

        console.log('📤 上传文件到:', filePath)

        // 上传到 Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, file, {
            contentType: file.type,
            upsert: true  // 允许覆盖已有文件
          })

        if (uploadError) {
          console.error('❌ 上传文件失败:', uploadError)
          continue
        }

        console.log('✅ 文件上传成功:', uploadData.path)

        // 检查文件是否已存在（去重）
        const { data: existingFile } = await supabase
          .from('files')
          .select('id')
          .eq('path', filePath)
          .maybeSingle()

        let fileId: string

        if (existingFile) {
          // 更新现有记录
          console.log('📝 更新现有文件记录:', existingFile.id)
          const { error: updateError } = await supabase
            .from('files')
            .update({
              name: file.name,
              size: file.size,
              type: file.type,
              uploaded_by: user?.id,
              tags: [
                'document',
                documentType,
                file.type.split('/')[0],
                `order:${orderId}`
              ]
            })
            .eq('id', existingFile.id)

          if (updateError) {
            console.error('❌ 更新文件记录失败:', updateError)
            await supabase.storage.from('documents').remove([filePath])
            continue
          }

          fileId = existingFile.id
        } else {
          // 插入新记录
          console.log('📝 创建新文件记录，document_type:', documentType)
          const { data: fileRecord, error: fileError } = await supabase
            .from('files')
            .insert({
              name: file.name,
              path: filePath,
              size: file.size,
              type: file.type,
              scope: 'order',
              ref_id: orderId,
              document_type: documentType,
              uploaded_by: user?.id,
              tags: [
                'document',
                documentType,
                file.type.split('/')[0],
                `order:${orderId}`
              ]
            })
            .select()
            .single()

          if (fileError) {
            console.error('❌ 记录文件元数据失败:', fileError)
            await supabase.storage.from('documents').remove([filePath])
            continue
          }

          fileId = fileRecord.id
        }

        uploadedFileIds.push(fileId)
        console.log('✅ 文件处理完成:', fileId)

      } catch (error) {
        console.error('❌ 处理文件失败:', file.name, error)
        continue
      }
    }

    if (uploadedFileIds.length === 0) {
      return NextResponse.json({ error: '没有文件上传成功' }, { status: 400 })
    }

    // 获取文件的访问 URL
    const { data: uploadedFiles } = await supabase
      .from('files')
      .select('id, name, path, size, type')
      .in('id', uploadedFileIds)

    const filesWithUrls = uploadedFiles?.map(file => {
      const { data } = supabase.storage
        .from('documents')
        .getPublicUrl(file.path)
      
      return {
        ...file,
        url: data.publicUrl
      }
    })

    console.log(`✅ 成功上传 ${uploadedFileIds.length} 个文件`)

    return NextResponse.json({
      success: true,
      file_ids: uploadedFileIds,
      files: filesWithUrls
    })

  } catch (error) {
    console.error('上传订单文档失败:', error)
    return NextResponse.json(
      { error: '上传失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
