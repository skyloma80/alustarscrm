import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { generateDiskPath } from '@/lib/utils/disk-paths'

// POST /api/orders/[id]/receipts/upload - 上传收款凭证
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id: orderId } = await params
    
    // 解析表单数据
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const paymentId = formData.get('payment_id') as string
    const paymentType = formData.get('payment_type') as string || 'deposit'
    
    if (!files || files.length === 0) {
      return NextResponse.json({ error: '没有文件上传' }, { status: 400 })
    }

    // 记录上传的文件路径
    const uploadedFileIds: string[] = []

    console.log('📁 开始处理文件上传，共', files.length, '个文件')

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

        // 收款类型映射（用于文件名）
        const paymentTypeLabels: Record<string, string> = {
          'deposit': '定金',
          'progress': '进度款',
          'final': '尾款',
          'full': '全款'
        }
        
        const typeLabel = paymentTypeLabels[paymentType] || paymentType
        
        // 使用原始文件名
        const originalFileName = file.name

        console.log('📋 生成文件路径...', { orderId, originalFileName, paymentType, typeLabel })

        // 获取订单、项目和客户信息（优先使用 customers.short_name）
        const { data: orderInfo, error: queryError } = await supabase
          .from('orders')
          .select(`
            order_number,
            project_id,
            projects!inner(
              name,
              customer_id,
              customers!inner(
                short_name,
                name
              )
            )
          `)
          .eq('id', orderId)
          .single()

        if (queryError || !orderInfo || !orderInfo.projects) {
          console.error('❌ 订单或项目信息不存在:', queryError)
          continue
        }

        const project = orderInfo.projects as any
        const customer = project.customers
        
        if (!customer) {
          console.error('❌ 客户信息缺失')
          continue
        }
        
        // 优先使用 short_name，如果没有则使用 name
        const customerName = customer.short_name || customer.name
        
        if (!customerName) {
          console.error('❌ 客户名称为空')
          continue
        }
        
        console.log('🏢 客户信息:', { 
          short_name: customer.short_name, 
          name: customer.name, 
          使用: customerName 
        })
        const projectName = project.name
        const orderNumber = orderInfo.order_number

        console.log('📋 订单信息:', { customerName, projectName, orderNumber, paymentType, typeLabel })

        // 构建基础文件路径（不包含文件名）
        const baseFolder = generateDiskPath({
          customerName,
          projectName,
          businessType: 'Orders',
          fileName: '',  // 传空，只返回目录路径
          orderNumber: `${orderNumber}/Receipts/${typeLabel}`
        })

        // 获取当前用户信息
        const { data: { user } } = await supabase.auth.getUser()
        const userName = user?.email?.split('@')[0] || 'user'

        // 检查文件是否存在
        let finalFileName = originalFileName
        const fileNameWithoutExt = originalFileName.replace(/\.[^/.]+$/, '')
        const fileExt = originalFileName.match(/\.[^/.]+$/)?.[0] || ''
        
        // 编码原始文件名用于检查
        const encodedOriginalFileName = Buffer.from(originalFileName)
          .toString('base64')
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=/g, '')
        
        // 列出文件夹中的所有文件
        const { data: existingFiles } = await supabase.storage
          .from('documents')
          .list(baseFolder, {
            limit: 100
          })

        // 检查是否有同名文件
        const fileExists = existingFiles?.some(f => f.name === encodedOriginalFileName)
        
        console.log('🔍 检查文件是否存在:', { 
          baseFolder, 
          encodedOriginalFileName,
          fileExists,
          filesInFolder: existingFiles?.length || 0
        })

        // 如果文件存在，添加时间戳和用户名
        if (fileExists) {
          const timestamp = new Date().toISOString()
            .replace(/T/, '-')
            .replace(/:/g, '-')
            .replace(/\..+/, '')  // yyyy-mm-dd-hh-mm-ss
          finalFileName = `${fileNameWithoutExt}-${timestamp}-${userName}${fileExt}`
          console.log('⚠️ 文件重复，使用新名称:', finalFileName)
        }

        // 生成最终路径
        const filePath = generateDiskPath({
          customerName,
          projectName,
          businessType: 'Orders',
          fileName: finalFileName,
          orderNumber: `${orderNumber}/Receipts/${typeLabel}`
        })

        console.log('📤 上传文件到:', filePath)
        console.log('📂 路径分解:', {
          customerName,
          projectName,
          businessType: 'Orders',
          orderNumber,
          subFolder: `${orderNumber}/Receipts/${typeLabel}`,
          原始文件名: originalFileName,
          最终文件名: finalFileName
        })

        // 上传到 Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, file, {
            contentType: file.type,
            upsert: false  // 不允许覆盖，因为我们已经处理了重复
          })

        if (uploadError) {
          console.error('❌ 上传文件失败:', uploadError)
          continue
        }

        console.log('✅ 收款凭证已保存到网盘:', uploadData.path)

        // 记录上传的文件路径（用于返回）
        uploadedFileIds.push(uploadData.path)

      } catch (error) {
        console.error('❌ 处理文件失败:', file.name, error)
        continue
      }
    }

    if (uploadedFileIds.length === 0) {
      return NextResponse.json({ error: '没有文件上传成功' }, { status: 400 })
    }

    // 生成文件的访问 URL
    const filesWithUrls = uploadedFileIds.map(path => {
      const { data } = supabase.storage
        .from('documents')
        .getPublicUrl(path)
      
      return {
        path,
        url: data.publicUrl
      }
    })

    console.log(`✅ 成功上传 ${uploadedFileIds.length} 个收款凭证到网盘`)

    return NextResponse.json({
      success: true,
      message: `成功上传 ${uploadedFileIds.length} 个文件到网盘`,
      files: filesWithUrls
    })

  } catch (error) {
    console.error('上传收款凭证失败:', error)
    return NextResponse.json(
      { error: '上传失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
