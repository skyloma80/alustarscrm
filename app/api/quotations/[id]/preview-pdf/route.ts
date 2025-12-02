import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import puppeteer from "puppeteer"

// 导入PDF生成函数（从send/route.ts复制）
async function generateQuotationPDFHTML(quotation: any, customer: any, items: any[]): Promise<string> {
  const formatCurrency = (amount: number) => {
    const currency = quotation.currency || 'USD'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const customerAddr = [customer.address, customer.city, customer.country].filter(Boolean).join(', ')
  const costBreakdown = quotation.cost_breakdown || {}
  const incotermTotal = Object.values(costBreakdown).reduce((sum: number, val: any) => sum + (parseFloat(val) || 0), 0)
  
  // 实时计算产品小计（不依赖可能错误的数据库值）
  const calculatedSubtotal = items.reduce((sum, item) => sum + (parseFloat(item.total_price) || 0), 0)
  // 实时计算总价
  const calculatedTotal = calculatedSubtotal + incotermTotal
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Arial', 'Helvetica', sans-serif;
      font-size: 11px;
      line-height: 1.6;
      color: #333;
    }
    .container {
      max-width: 100%;
      padding: 20px;
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
      border-bottom: 3px solid #667eea;
      padding-bottom: 20px;
    }
    .header h1 {
      font-size: 32px;
      font-weight: bold;
      margin-bottom: 5px;
      color: #667eea;
    }
    .header .subtitle {
      font-size: 14px;
      color: #666;
    }
    .header .quotation-number {
      font-size: 20px;
      font-weight: bold;
      margin-top: 10px;
      color: #333;
    }
    .info-section {
      display: flex;
      justify-content: space-between;
      margin-bottom: 25px;
    }
    .info-box {
      flex: 1;
      padding: 15px;
      border: 1px solid #ddd;
      margin: 0 10px;
      background-color: #f9fafb;
    }
    .info-box:first-child {
      margin-left: 0;
    }
    .info-box:last-child {
      margin-right: 0;
    }
    .info-box h3 {
      font-size: 13px;
      font-weight: bold;
      margin-bottom: 10px;
      color: #667eea;
      border-bottom: 1px solid #667eea;
      padding-bottom: 5px;
    }
    .info-box p {
      margin: 5px 0;
      font-size: 11px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    table th,
    table td {
      border: 1px solid #ddd;
      padding: 10px 8px;
      text-align: left;
    }
    table th {
      background-color: #667eea;
      color: white;
      font-weight: bold;
      font-size: 11px;
    }
    table td {
      font-size: 10px;
    }
    .text-right {
      text-align: right;
    }
    .text-center {
      text-align: center;
    }
    .summary {
      margin-top: 20px;
      margin-left: auto;
      width: 350px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #eee;
      font-size: 12px;
    }
    .summary-row.subtotal {
      font-weight: 600;
      border-top: 2px solid #ddd;
      margin-top: 5px;
      padding-top: 10px;
    }
    .summary-row.total {
      font-weight: bold;
      font-size: 15px;
      color: #667eea;
      border-top: 3px solid #667eea;
      border-bottom: 3px solid #667eea;
      padding: 12px 0;
      margin-top: 10px;
    }
    .terms {
      margin-top: 25px;
      padding: 15px;
      background-color: #f9fafb;
      border-left: 4px solid #667eea;
    }
    .terms h4 {
      font-size: 12px;
      margin-bottom: 8px;
      color: #667eea;
    }
    .terms p {
      font-size: 10px;
      margin: 4px 0;
      line-height: 1.5;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 2px solid #ddd;
      text-align: center;
    }
    .footer p {
      margin: 5px 0;
      font-size: 10px;
      color: #666;
    }
    .incoterm-costs {
      margin: 15px 0;
      padding: 12px;
      background-color: #f0f4ff;
      border: 1px solid #c7d2fe;
      border-radius: 4px;
    }
    .incoterm-costs h4 {
      font-size: 11px;
      margin-bottom: 8px;
      color: #667eea;
    }
    .cost-item {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 10px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>QUOTATION</h1>
      <div class="quotation-number">No. ${quotation.quotation_number}</div>
      <div class="subtitle">Date: ${formatDate(quotation.created_at)}</div>
    </div>

    <div class="info-section">
      <div class="info-box">
        <h3>TO</h3>
        <p><strong>Company:</strong> ${customer.name || '-'}</p>
        <p><strong>Address:</strong> ${customerAddr || '-'}</p>
        <p><strong>Phone:</strong> ${customer.phone || '-'}</p>
        <p><strong>Email:</strong> ${customer.email || '-'}</p>
      </div>
      <div class="info-box">
        <h3>FROM</h3>
        <p><strong>Company:</strong> AluStartsCRM</p>
        <p><strong>Valid Until:</strong> ${quotation.valid_until ? formatDate(quotation.valid_until) : '-'}</p>
        <p><strong>Currency:</strong> ${quotation.currency || 'USD'}</p>
        <p><strong>Incoterm:</strong> ${quotation.incoterm || 'FOB'}</p>
      </div>
    </div>

    ${quotation.port_of_loading || quotation.port_of_destination ? `
    <div class="info-section">
      <div class="info-box">
        <h3>Shipping Information</h3>
        ${quotation.port_of_loading ? `<p><strong>Port of Loading:</strong> ${quotation.port_of_loading}</p>` : ''}
        ${quotation.port_of_destination ? `<p><strong>Port of Destination:</strong> ${quotation.port_of_destination}</p>` : ''}
        ${quotation.total_weight ? `<p><strong>Total Weight:</strong> ${quotation.total_weight} kg</p>` : ''}
        ${quotation.total_volume ? `<p><strong>Total Volume:</strong> ${quotation.total_volume} m³</p>` : ''}
      </div>
    </div>
    ` : ''}

    <table>
      <thead>
        <tr>
          <th style="width: 5%;">No.</th>
          <th style="width: 25%;">Product Name</th>
          <th style="width: 12%;">SKU / Part#</th>
          <th style="width: 8%;">Qty</th>
          <th style="width: 8%;">Unit</th>
          <th style="width: 12%;">Unit Price</th>
          <th style="width: 15%;">Amount</th>
          <th style="width: 15%;">Remarks</th>
        </tr>
      </thead>
      <tbody>
        ${items.map((item: any, index: number) => `
          <tr>
            <td class="text-center">${index + 1}</td>
            <td>${item.product_name || '-'}</td>
            <td style="font-family: monospace;">${item.products?.sku || '-'}${item.products?.part_number ? '<br/><span style="font-size: 9px; color: #666;">' + item.products.part_number + '</span>' : ''}</td>
            <td class="text-right">${item.quantity || 0}</td>
            <td>${item.unit || 'pcs'}</td>
            <td class="text-right">${formatCurrency(parseFloat(item.unit_price) || 0)}</td>
            <td class="text-right">${formatCurrency(parseFloat(item.total_price) || 0)}</td>
            <td style="font-size: 9px;">${item.notes || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    ${incotermTotal > 0 ? `
    <div class="incoterm-costs">
      <h4>Additional Costs (${quotation.incoterm || 'FOB'})</h4>
      ${Object.entries(costBreakdown).map(([key, value]: [string, any]) => {
        if (!value || parseFloat(value) === 0) return ''
        const label = key.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
        return `<div class="cost-item"><span>${label}:</span><span>${formatCurrency(parseFloat(value))}</span></div>`
      }).join('')}
    </div>
    ` : ''}

    <div class="summary">
      <div class="summary-row">
        <span>Subtotal (Products):</span>
        <span>${formatCurrency(calculatedSubtotal)}</span>
      </div>
      ${incotermTotal > 0 ? `
      <div class="summary-row">
        <span>Additional Costs:</span>
        <span>${formatCurrency(incotermTotal)}</span>
      </div>
      ` : ''}
      <div class="summary-row total">
        <span>GRAND TOTAL:</span>
        <span>${formatCurrency(calculatedTotal)}</span>
      </div>
    </div>

    ${quotation.payment_terms || quotation.delivery_terms || quotation.notes ? `
    <div class="terms">
      <h4>Terms & Conditions</h4>
      ${quotation.payment_terms ? `<p><strong>Payment Terms:</strong> ${quotation.payment_terms}</p>` : ''}
      ${quotation.delivery_terms ? `<p><strong>Delivery Terms:</strong> ${quotation.delivery_terms}</p>` : ''}
      ${quotation.notes ? `<p><strong>Notes:</strong> ${quotation.notes}</p>` : ''}
    </div>
    ` : ''}

    <div class="footer">
      <p><strong>Thank you for your business!</strong></p>
      <p>Generated on ${new Date().toLocaleString('en-US')} | This is a system-generated quotation</p>
    </div>
  </div>
</body>
</html>
  `
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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
        customers (
          id,
          name,
          email,
          phone,
          address,
          city,
          country
        )
      `)
      .eq("id", id)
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

    // Load quotation items with product details
    const { data: items, error: itemsError } = await supabase
      .from("quotation_items")
      .select(`
        *,
        products (
          sku,
          part_number
        )
      `)
      .eq("quotation_id", id)
      .order("sort_order")

    if (itemsError) throw itemsError

    console.log(`\n🔍 生成PDF预览: ${quotation.quotation_number}`)

    // Generate PDF
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    
    const page = await browser.newPage()
    const pdfHtml = await generateQuotationPDFHTML(quotation, customer, items || [])
    await page.setContent(pdfHtml, { waitUntil: 'networkidle0' })
    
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

    // 保存临时PDF到Storage用于预览
    const pdfFileName = `${quotation.quotation_number}_preview_${new Date().getTime()}.pdf`
    const storagePath = `quotations/${quotation.quotation_number}/preview/${pdfFileName}`
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePath, pdfBuffer, {
        contentType: 'application/pdf',
        cacheControl: '300', // 5分钟缓存
        upsert: true
      })
    
    if (uploadError) {
      console.error('❌ 预览PDF上传失败:', uploadError)
      throw uploadError
    }

    // 生成公开访问URL（临时）
    const { data: { publicUrl } } = supabase.storage
      .from('documents')
      .getPublicUrl(storagePath)

    console.log(`✅ 预览PDF已生成: ${publicUrl}\n`)

    return NextResponse.json({
      success: true,
      previewUrl: publicUrl,
      fileName: pdfFileName
    })

  } catch (error: any) {
    console.error("Error generating preview PDF:", error)
    return NextResponse.json(
      { error: error.message || "Failed to generate preview PDF" },
      { status: 500 }
    )
  }
}
