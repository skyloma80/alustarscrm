import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import puppeteer from "puppeteer"
import { generateFilePathFromDB } from "@/lib/utils/file-paths"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Await params first (Next.js 15 requirement)
    const { id } = await params
    
    const supabase = await createClient()

    // Verify quotation exists
    const { data: quotation, error } = await supabase
      .from("quotations")
      .select("quotation_number")
      .eq("id", id)
      .single()

    if (error || !quotation) {
      return NextResponse.json(
        { error: "Quotation not found" },
        { status: 404 }
      )
    }

    // Get language from query params (default: en)
    const { searchParams } = new URL(request.url)
    const lang = searchParams.get('lang') || 'en'

    // Generate PDF using Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    
    const page = await browser.newPage()
    
    // Fix: Puppeteer should always access localhost (internal), regardless of external request origin
    // This is important for Docker/VPN scenarios where the external IP may not be accessible from within the container
    const port = request.nextUrl.port || '3000'
    const protocol = request.nextUrl.protocol
    const puppeteerBaseUrl = `${protocol}//localhost:${port}`
    
    // Original hostname for cookie domain (to maintain authentication)
    const originalHostname = request.nextUrl.hostname
    
    console.log('🌐 External request from:', request.nextUrl.origin)
    console.log('🔗 Puppeteer will access:', puppeteerBaseUrl)
    
    // 获取当前请求的 cookies 并设置到 Puppeteer 页面
    // Cookie domain 必须设置为 localhost（Puppeteer 访问的地址），否则 cookie 不会被发送
    const cookies = request.headers.get('cookie')
    if (cookies) {
      const cookieArray = cookies.split(';').map(cookie => {
        const [name, ...valueParts] = cookie.trim().split('=')
        const value = valueParts.join('=')
        // Cookie domain must match the URL Puppeteer accesses (localhost)
        return { name, value, domain: 'localhost' }
      })
      console.log('🍪 Setting cookies with domain: localhost')
      console.log('🍪 Cookie count:', cookieArray.length)
      console.log('🍪 Original request from:', originalHostname)
      await page.setCookie(...cookieArray)
    } else {
      console.warn('⚠️ No cookies found in request - authentication may fail')
    }
    
    const htmlUrl = lang === 'zh' 
      ? `${puppeteerBaseUrl}/api/quotations/${id}/pdf`
      : `${puppeteerBaseUrl}/api/quotations/${id}/pdf-en`
    
    console.log('🔗 PDF generation URL:', htmlUrl)
    await page.goto(htmlUrl, { waitUntil: 'networkidle0' })
    
    // Generate PDF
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

    // Save PDF to disk (网盘)
    const fileName = `Quotation-${quotation.quotation_number}-${lang}.pdf`
    try {
      console.log('📋 开始保存PDF到网盘:', {
        quotation_id: id,
        fileName,
        size: pdfBuffer.length
      })

      // Generate file path
      const { path: filePath, error: pathError } = await generateFilePathFromDB({
        scope: 'quotation',
        refId: id,
        category: 'quotation',
        fileName: fileName,
        supabase: supabase  // 传递服务器端 supabase 客户端
      })

      if (pathError) {
        console.error('❌ 文件路径生成失败:', pathError)
        throw pathError
      }

      if (!filePath) {
        console.error('❌ 文件路径为空')
        throw new Error('Failed to generate file path')
      }

      console.log('📁 生成的文件路径:', filePath)

      // Upload to storage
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

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        console.error('❌ 无法获取当前用户')
        throw new Error('No authenticated user')
      }

      // Save file record - 先检查是否存在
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
            scope: 'quotation',
            ref_id: id,
            document_type: 'quotation',
            tags: ['pdf', 'quotation', lang]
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
            scope: 'quotation',
            ref_id: id,
            document_type: 'quotation',
            tags: ['pdf', 'quotation', lang],
            uploaded_by: user.id  // 使用 uploaded_by 字段
          })
        dbError = error
      }

      if (dbError) {
        console.error('❌ 保存文件记录失败:', dbError)
        throw dbError
      }

      console.log(`✅ PDF saved to disk successfully: ${filePath}`)
    } catch (saveError: any) {
      console.error('⚠️ Failed to save PDF to disk (non-blocking):', {
        error: saveError,
        message: saveError?.message,
        details: saveError?.details,
        hint: saveError?.hint
      })
      // Don't throw - PDF download should still work
    }

    // Return PDF as download
    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })

  } catch (error: any) {
    console.error("Error generating PDF:", error)
    return NextResponse.json(
      { error: error.message || "Failed to generate PDF" },
      { status: 500 }
    )
  }
}
