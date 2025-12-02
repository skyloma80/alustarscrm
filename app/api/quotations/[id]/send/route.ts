import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import puppeteer from "puppeteer"
import { EmailService } from "@/lib/services/email-service"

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

    // Load quotation with customer info and contacts
    const { data: quotation, error: quotationError } = await supabase
      .from("quotations")
      .select(`
        *,
        projects (name, project_number),
        customers (
          id,
          name,
          email,
          phone,
          address,
          city,
          country,
          customer_contacts (
            id,
            name,
            email,
            is_primary
          )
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

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      )
    }

    // 📧 获取客户邮箱（只使用联系人邮箱）
    let customerEmail = '';
    let emailSource = '';
    const contacts = customer.customer_contacts || [];

    // 1️⃣ 首先尝试获取主要联系人的邮箱
    const primaryContact = contacts.find((c: any) => c.is_primary && c.email);
    if (primaryContact?.email) {
      customerEmail = primaryContact.email;
      emailSource = 'primary_contact';
      console.log(`📧 [客户 ${customer.name}] 使用主要联系人邮箱: ${customerEmail}`);
    }
    // 2️⃣ 如果没有主要联系人，尝试获取任何有邮箱的联系人
    else {
      const contactWithEmail = contacts.find((c: any) => c.email);
      if (contactWithEmail?.email) {
        customerEmail = contactWithEmail.email;
        emailSource = 'contact';
        console.log(`📧 [客户 ${customer.name}] 使用联系人邮箱: ${customerEmail}`);
      }
      // ❌ 不再回退到客户邮箱，强制使用联系人邮箱
      else {
        console.error(`❌ [客户 ${customer.name}] 没有联系人邮箱（不使用客户公司邮箱）`);
      }
    }

    if (!customerEmail) {
      return NextResponse.json(
        { error: "Customer contact email not found. Please add a contact person with email to this customer." },
        { status: 400 }
      )
    }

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

    console.log(`\n📄 开始生成报价单PDF: ${quotation.quotation_number}`)
    console.log(`👤 客户: ${customer.name}`)
    console.log(`📧 收件人: ${customerEmail}\n`)

    // Step 1: Generate PDF using Puppeteer (setContent方式，无需认证)
    console.log('🔧 步骤1: 生成PDF...')
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    
    const page = await browser.newPage()
    
    // 生成PDF HTML内容
    const pdfHtml = generateQuotationPDFHTML(quotation, customer, items || [])
    
    // 直接设置HTML内容（无需访问URL，避免认证问题）
    await page.setContent(pdfHtml, { waitUntil: 'networkidle0' })
    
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
    console.log('✅ 步骤1完成: PDF生成成功\n')

    // Step 2: 💾 保存PDF到Supabase Storage作为留底
    console.log('💾 步骤2: 保存PDF到Storage...')
    const pdfFileName = `${quotation.quotation_number}_${new Date().getTime()}.pdf`
    const storagePath = `quotations/${quotation.quotation_number}/${pdfFileName}`
    
    console.log(`   文件路径: ${storagePath}`)
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePath, pdfBuffer, {
        contentType: 'application/pdf',
        cacheControl: '3600',
        upsert: false
      })
    
    if (uploadError) {
      console.error('❌ PDF上传失败:', uploadError)
      // 上传失败不影响发送，继续执行
    } else {
      console.log(`   ✅ PDF已保存: ${uploadData.path}`)
      
      // 更新quotation记录，保存PDF路径
      await supabase
        .from('quotations')
        .update({ pdf_file_path: storagePath })
        .eq('id', id)
      
      console.log('✅ 步骤2完成: PDF已保存到Storage\n')
    }

    // Step 3: Send email
    console.log('📧 步骤3: 发送邮件...')
    const emailService = await EmailService.getInstance()
    
    const emailHtml = generateQuotationEmail(quotation, customer)
    
    console.log(`   收件人: ${customerEmail} (来源: ${emailSource})`);
    
    let emailSent = false;
    let emailError = null;
    
    try {
      const result = await emailService.sendEmail({
        to: customerEmail,
        subject: `Quotation ${quotation.quotation_number} from AluStartsCRM`,
        html: emailHtml,
        attachments: [
          {
            filename: `Quotation-${quotation.quotation_number}.pdf`,
            content: Buffer.from(pdfBuffer),
            contentType: 'application/pdf'
          }
        ]
      });
      
      emailSent = result.success;
      emailError = result.error;
      
      if (emailSent) {
        console.log(`   ✅ 邮件发送成功`);
        console.log('✅ 步骤3完成: 邮件已发送\n');
        console.log('🎉 报价单发送流程全部完成！\n');
      } else {
        console.error(`   ❌ 邮件发送失败: ${emailError}`);
      }
    } catch (error: any) {
      console.error(`❌ 报价单邮件发送异常:`, error);
      emailSent = false;
      emailError = error.message || 'Email sending exception';
    }

    // 只有发送成功时才更新为"Sent"状态
    if (emailSent) {
      const { error: updateError } = await supabase
        .from("quotations")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
        })
        .eq("id", id)

      if (updateError) {
        console.error('❌ 更新报价单状态失败:', updateError);
        throw updateError;
      }
    } else {
      // 发送失败时不更新状态，返回错误
      return NextResponse.json(
        { 
          error: "Failed to send email",
          details: emailError,
          quotationId: id,
          status: quotation.status // 保持原状态
        },
        { status: 500 }
      )
    }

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

// 生成报价单PDF HTML（参考采购订单样式）
function generateQuotationPDFHTML(quotation: any, customer: any, items: any[]): string {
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
      ${quotation.valid_until ? `
      <div class="info-row">
        <span class="info-label">Valid Until:</span>
        <span class="info-value">${new Date(quotation.valid_until).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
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
