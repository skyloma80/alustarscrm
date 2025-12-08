import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { generateFilePathFromDB } from '@/lib/utils/file-paths'

// POST /api/purchase-orders/[id]/payments/upload - 上传付款凭证
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id: purchaseOrderId } = await params
    
    // 解析表单数据
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const paymentId = formData.get('payment_id') as string
    const paymentType = formData.get('payment_type') as string || 'deposit'
    
    if (!files || files.length === 0) {
      return NextResponse.json({ error: '没有文件上传' }, { status: 400 })
    }
    
    // 根据付款类型确定document_type
    const documentTypeMap: Record<string, string> = {
      'deposit': 'po_deposit_voucher',      // 定金付款凭证
      'progress': 'po_progress_voucher',     // 进度款付款凭证
      'final': 'po_final_voucher',          // 尾款付款凭证
      'full': 'po_full_payment_voucher'     // 全款付款凭证
    }
    const documentType = documentTypeMap[paymentType] || 'po_payment_voucher'

    // 上传文件并记录到 files 表
    const uploadedFileIds: string[] = []
    const { data: { user } } = await supabase.auth.getUser()

    console.log('📁 开始处理付款凭证上传，共', files.length, '个文件')

    for (const file of files) {
      try {
        // 验证文件大小（最大 10MB）
        if (file.size > 10 * 1024 * 1024) {
          console.warn(`⚠️ 文件 ${file.name} 超过 10MB，跳过`)
          continue
        }

        // 验证文件类型
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf']
        if (!allowedTypes.includes(file.type)) {
          console.warn(`⚠️ 文件 ${file.name} 格式不支持，跳过`)
          continue
        }

        // 生成文件名（添加时间戳避免冲突）
        const timestamp = Date.now()
        const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
        const fileName = `payment-voucher-${timestamp}-${cleanFileName}`

        console.log('📋 生成文件路径...', { purchaseOrderId, fileName, documentType })

        // 使用统一的路径生成函数（采购订单使用 'order' scope）
        const { path: filePath, error: pathError } = await generateFilePathFromDB({
          scope: 'order',
          refId: purchaseOrderId,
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
            upsert: true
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
                'payment_voucher',
                'payment',
                file.type.split('/')[0],
                `purchase_order:${purchaseOrderId}`,
                ...(paymentId ? [`po_payment:${paymentId}`] : [])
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
              scope: 'purchase_order',
              ref_id: purchaseOrderId,
              document_type: documentType,
              uploaded_by: user?.id,
              tags: [
                'payment_voucher',
                'payment',
                paymentType,
                file.type.split('/')[0],
                `purchase_order:${purchaseOrderId}`,
                ...(paymentId ? [`po_payment:${paymentId}`] : [])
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

    console.log(`✅ 成功上传 ${uploadedFileIds.length} 个付款凭证`)

    return NextResponse.json({
      success: true,
      file_ids: uploadedFileIds,
      files: filesWithUrls
    })

  } catch (error) {
    console.error('上传付款凭证失败:', error)
    return NextResponse.json(
      { error: '上传失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
