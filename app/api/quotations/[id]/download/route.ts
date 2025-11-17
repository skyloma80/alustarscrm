import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import puppeteer from "puppeteer"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()

    // Verify quotation exists
    const { data: quotation, error } = await supabase
      .from("quotations")
      .select("quotation_number")
      .eq("id", params.id)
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
    
    // Get HTML content based on language
    const baseUrl = request.nextUrl.origin
    const htmlUrl = lang === 'zh' 
      ? `${baseUrl}/api/quotations/${params.id}/pdf`
      : `${baseUrl}/api/quotations/${params.id}/pdf-en`
    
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

    // Return PDF as download
    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Quotation-${quotation.quotation_number}.pdf"`,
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
