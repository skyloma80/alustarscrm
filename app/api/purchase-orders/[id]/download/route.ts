import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import puppeteer from 'puppeteer'
import { generateFilePathFromDB } from '@/lib/utils/file-paths'

/**
 * GET /api/purchase-orders/[id]/download
 * 生成采购订单PDF并存储到网盘，同时返回PDF供下载
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: poId } = await params
    const supabase = await createClient()

    // 验证采购订单存在
    const { data: po, error: poError } = await supabase
      .from('purchase_orders')
      .select('*')
      .eq('id', poId)
      .single()

    if (poError || !po) {
      return NextResponse.json({ error: '采购订单不存在' }, { status: 404 })
    }

    console.log('📋 开始生成采购订单PDF:', {
      po_id: poId,
      po_number: po.po_number
    })

    // 使用 Puppeteer 生成 PDF
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })

    const page = await browser.newPage()

    // 获取内部访问地址
    const port = request.nextUrl.port || '3000'
    const protocol = request.nextUrl.protocol
    const puppeteerBaseUrl = `${protocol}//localhost:${port}`

    // 设置 cookies
    const cookies = request.headers.get('cookie')
    if (cookies) {
      const cookieArray = cookies.split(';').map(cookie => {
        const [name, ...valueParts] = cookie.trim().split('=')
        const value = valueParts.join('=')
        return { name, value, domain: 'localhost' }
      })
      await page.setCookie(...cookieArray)
    }

    // 访问采购订单 HTML 生成页面
    const htmlUrl = `${puppeteerBaseUrl}/api/purchase-orders/${poId}/html`
    console.log('🔗 采购订单 HTML URL:', htmlUrl)
    
    await page.goto(htmlUrl, { waitUntil: 'networkidle0' })

    // 生成 PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      }
    })

    await browser.close()

    console.log('✅ PDF生成成功，大小:', pdfBuffer.length, 'bytes')

    // 保存 PDF 到网盘
    const fileName = `${po.po_number}.pdf`
    try {
      console.log('📋 开始保存采购订单PDF到网盘:', {
        po_id: poId,
        fileName,
        size: pdfBuffer.length
      })

      // 生成文件路径（采购订单使用 order scope）
      const { path: filePath, error: pathError } = await generateFilePathFromDB({
        scope: 'order',
        refId: poId,
        category: 'po',  // 使用 po 作为文档类型
        fileName: fileName,
        supabase: supabase
      })

      if (pathError) {
        console.error('❌ 文件路径生成失败:', pathError)
        throw pathError
      }

      console.log('📁 生成的文件路径:', filePath)

      // 上传到 Storage
      const { error: uploadError } = await supabase
        .storage
        .from('documents')
        .upload(filePath, pdfBuffer, {
          contentType: 'application/pdf',
          upsert: true
        })

      if (uploadError) {
        console.error('❌ 上传到Storage失败:', uploadError)
        throw uploadError
      }

      console.log('✅ 上传到Storage成功')

      // 获取当前用户
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        console.error('❌ 无法获取当前用户')
        throw new Error('No authenticated user')
      }

      // 保存文件记录
      const { data: existingFile } = await supabase
        .from('files')
        .select('id')
        .eq('path', filePath)
        .maybeSingle()

      let dbError
      if (existingFile) {
        // 更新现有记录
        const { error } = await supabase
          .from('files')
          .update({
            name: fileName,
            size: pdfBuffer.length,
            type: 'application/pdf',
            scope: 'order',
            ref_id: poId,
            document_type: 'po',
            tags: ['pdf', 'purchase_order', po.po_number],
            uploaded_by: user.id
          })
          .eq('id', existingFile.id)
        dbError = error
      } else {
        // 插入新记录
        const { error } = await supabase
          .from('files')
          .insert({
            name: fileName,
            path: filePath,
            size: pdfBuffer.length,
            type: 'application/pdf',
            scope: 'order',
            ref_id: poId,
            document_type: 'po',
            tags: ['pdf', 'purchase_order', po.po_number],
            uploaded_by: user.id
          })
        dbError = error
      }

      if (dbError) {
        console.error('❌ 保存文件记录失败:', dbError)
        throw dbError
      }

      console.log(`✅ 采购订单 PDF 已保存到网盘: ${filePath}`)
    } catch (saveError: any) {
      console.error('⚠️ 保存采购订单PDF到网盘失败 (非阻塞):', {
        error: saveError,
        message: saveError?.message
      })
      // 不抛出异常 - PDF 下载仍应继续
    }

    // 返回 PDF 供下载
    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch (error: any) {
    console.error('生成采购订单PDF失败:', error)
    return NextResponse.json(
      { error: error.message || '生成PDF失败' },
      { status: 500 }
    )
  }
}
