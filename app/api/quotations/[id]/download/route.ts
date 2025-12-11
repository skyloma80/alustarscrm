import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import puppeteer from "puppeteer"
import { generateBusinessDocumentPath } from "@/lib/utils/disk-paths"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Await params first (Next.js 15 requirement)
    const { id } = await params
    
    const supabase = await createClient()

    // Verify quotation exists and get project info (使用 customers.short_name)
    const { data: quotation, error } = await supabase
      .from("quotations")
      .select(`
        quotation_number,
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

    // Save PDF to disk (网盘) - 添加时间戳支持多版本
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5) // 2025-12-10T15-23-45
    const fileName = `Quotation-${quotation.quotation_number}_${timestamp}.pdf`
    try {
      console.log('📋 开始保存PDF到网盘:', {
        quotation_id: id,
        fileName,
        size: pdfBuffer.length
      })

      // Generate file path using disk structure with quotation number as subfolder
      const filePath = await generateBusinessDocumentPath(
        'Quotations',
        fileName,
        id,
        'quotation',
        quotation.quotation_number  // 使用报价单号作为子文件夹
      )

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

      console.log('✅ PDF已保存到网盘:', filePath)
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
