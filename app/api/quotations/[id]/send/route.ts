import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import puppeteer from "puppeteer"
import { EmailService } from "@/lib/services/email-service"

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Load quotation with customer info
    const { data: quotation, error: quotationError } = await supabase
      .from("quotations")
      .select(`
        *,
        projects (name, project_number),
        customers (name, email, phone, address, city, country)
      `)
      .eq("id", params.id)
      .single()

    if (quotationError) throw quotationError
    if (!quotation) {
      return NextResponse.json(
        { error: "Quotation not found" },
        { status: 404 }
      )
    }

    const customer = Array.isArray(quotation.customers)
      ? quotation.customers[0]
      : quotation.customers

    if (!customer?.email) {
      return NextResponse.json(
        { error: "Customer email not found" },
        { status: 400 }
      )
    }

    // Load quotation items
    const { data: items, error: itemsError } = await supabase
      .from("quotation_items")
      .select("*")
      .eq("quotation_id", params.id)
      .order("sort_order")

    if (itemsError) throw itemsError

    // Generate PDF using Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    
    const page = await browser.newPage()
    
    // Get HTML content
    const baseUrl = request.nextUrl.origin
    const htmlUrl = `${baseUrl}/api/quotations/${params.id}/pdf-en`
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

    // Send email
    const emailService = await EmailService.getInstance()
    
    const emailHtml = generateQuotationEmail(quotation, customer)
    
    await emailService.sendEmail({
      to: customer.email,
      subject: `Quotation ${quotation.quotation_number} - ${customer.name}`,
      html: emailHtml,
      attachments: [
        {
          filename: `Quotation-${quotation.quotation_number}.pdf`,
          content: Buffer.from(pdfBuffer),
          contentType: 'application/pdf'
        }
      ]
    })

    // Update quotation status
    const { error: updateError } = await supabase
      .from("quotations")
      .update({
        status: "Sent",
        sent_at: new Date().toISOString(),
      })
      .eq("id", params.id)

    if (updateError) throw updateError

    return NextResponse.json({
      success: true,
      message: "Quotation sent successfully"
    })

  } catch (error: any) {
    console.error("Error sending quotation:", error)
    return NextResponse.json(
      { error: error.message || "Failed to send quotation" },
      { status: 500 }
    )
  }
}

function generateQuotationEmail(quotation: any, customer: any): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 10px 10px 0 0;
      text-align: center;
    }
    .content {
      background: #f9fafb;
      padding: 30px;
      border-radius: 0 0 10px 10px;
    }
    .quotation-info {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
      border-left: 4px solid #667eea;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .info-label {
      color: #6b7280;
      font-weight: 500;
    }
    .info-value {
      color: #1f2937;
      font-weight: 600;
    }
    .button {
      display: inline-block;
      background: #667eea;
      color: white;
      padding: 12px 30px;
      text-decoration: none;
      border-radius: 6px;
      margin: 20px 0;
      font-weight: 500;
    }
    .footer {
      text-align: center;
      color: #6b7280;
      font-size: 14px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1 style="margin: 0; font-size: 28px;">Quotation</h1>
    <p style="margin: 10px 0 0 0; opacity: 0.9;">Your quotation is ready</p>
  </div>
  
  <div class="content">
    <p>Dear ${customer.name},</p>
    
    <p>Thank you for your interest in our products/services. Please find attached our quotation for your review.</p>
    
    <div class="quotation-info">
      <h3 style="margin-top: 0; color: #667eea;">Quotation Details</h3>
      <div class="info-row">
        <span class="info-label">Quotation Number:</span>
        <span class="info-value">${quotation.quotation_number}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Total Amount:</span>
        <span class="info-value">${quotation.currency || 'USD'} ${quotation.final_amount.toFixed(2)}</span>
      </div>
      ${quotation.expired_at ? `
      <div class="info-row">
        <span class="info-label">Valid Until:</span>
        <span class="info-value">${new Date(quotation.expired_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>
      ` : ''}
    </div>
    
    <p>The detailed quotation is attached to this email in PDF format. Please review it carefully and feel free to contact us if you have any questions.</p>
    
    <p>We look forward to working with you!</p>
    
    <div class="footer">
      <p><strong>AluStartsCRM</strong></p>
      <p>This is an automated email. Please do not reply directly to this message.</p>
    </div>
  </div>
</body>
</html>
  `
}
