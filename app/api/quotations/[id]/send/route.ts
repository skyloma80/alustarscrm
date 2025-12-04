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

    console.log(`\n📄 准备报价单PDF: ${quotation.quotation_number}`)
    console.log(`👤 客户: ${customer.name}`)
    console.log(`📧 收件人: ${customerEmail}\n`)

    let pdfBuffer: Buffer | null = null
    let storagePath = ''

    // Step 1: 检查网盘中是否已有PDF
    console.log('🔍 步骤1: 检查网盘中是否已有PDF...')
    
    // 查找最新的PDF文件
    const { data: existingFiles } = await supabase.storage
      .from('documents')
      .list(`quotations/${quotation.quotation_number}`, {
        sortBy: { column: 'created_at', order: 'desc' }
      })

    let useExistingPDF = false
    
    if (existingFiles && existingFiles.length > 0) {
      const latestPDF = existingFiles[0]
      storagePath = `quotations/${quotation.quotation_number}/${latestPDF.name}`
      
      console.log(`   ✅ 找到已保存的PDF: ${storagePath}`)
      
      // 从网盘下载PDF
      const { data: downloadData, error: downloadError } = await supabase.storage
        .from('documents')
        .download(storagePath)
      
      if (!downloadError && downloadData) {
        const arrayBuffer = await downloadData.arrayBuffer()
        pdfBuffer = Buffer.from(new Uint8Array(arrayBuffer))
        useExistingPDF = true
        console.log(`   ✅ 使用网盘中的PDF (${(pdfBuffer.length / 1024).toFixed(2)} KB)`)
        console.log('✅ 步骤1完成: 使用现有PDF\n')
      } else {
        console.log(`   ⚠️  下载失败: ${downloadError?.message}，将重新生成`)
      }
    } else {
      console.log('   📝 网盘中没有PDF，需要生成新的')
    }

    // Step 2: 如果网盘中没有PDF，则生成新的
    if (!useExistingPDF) {
      console.log('🔧 步骤2: 生成新的PDF...')
      
      // 调用统一的 PDF 生成 API (pdf-en)，确保格式一致
      const pdfApiUrl = `${request.nextUrl.origin}/api/quotations/${id}/pdf-en`
      console.log(`   📡 调用 PDF API: ${pdfApiUrl}`)
      
      const pdfHtmlResponse = await fetch(pdfApiUrl, {
        headers: {
          cookie: request.headers.get('cookie') || ''
        }
      })
      
      if (!pdfHtmlResponse.ok) {
        throw new Error(`Failed to fetch PDF HTML: ${pdfHtmlResponse.statusText}`)
      }
      
      const pdfHtml = await pdfHtmlResponse.text()
      
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      })
      
      const page = await browser.newPage()
      
      // 设置HTML内容
      await page.setContent(pdfHtml, { waitUntil: 'networkidle0' })
      
      // Generate PDF
      pdfBuffer = await page.pdf({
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
      console.log(`   ✅ PDF生成成功 (${(pdfBuffer.length / 1024).toFixed(2)} KB)`)

      // 保存到网盘
      console.log('💾 保存PDF到Storage...')
      const pdfFileName = `${quotation.quotation_number}_${new Date().getTime()}.pdf`
      storagePath = `quotations/${quotation.quotation_number}/${pdfFileName}`
      
      console.log(`   文件路径: ${storagePath}`)
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('documents')
        .upload(storagePath, pdfBuffer, {
          contentType: 'application/pdf',
          cacheControl: '3600',
          upsert: false
        })
      
      if (uploadError) {
        console.error('   ❌ PDF上传失败:', uploadError)
        // 上传失败不影响发送，继续执行
      } else {
        console.log(`   ✅ PDF已保存: ${uploadData.path}`)
        
        // 更新quotation记录，保存PDF路径
        await supabase
          .from('quotations')
          .update({ pdf_file_path: storagePath })
          .eq('id', id)
      }
      
      console.log('✅ 步骤2完成: PDF已生成并保存\n')
    }

    // 确保 PDF 已准备好
    if (!pdfBuffer) {
      throw new Error('Failed to prepare PDF for sending')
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
        subject: `Quotation ${quotation.quotation_number} from AluStars`,
        html: emailHtml,
        attachments: [
          {
            filename: `Quotation-${quotation.quotation_number}.pdf`,
            content: pdfBuffer,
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

// ❌ 已删除旧的 generateQuotationPDFHTML 函数
// ✅ 现在统一使用 /api/quotations/[id]/pdf-en API 生成 PDF
// 这样确保下载和发送的 PDF 格式完全一致
//
// 📊 架构说明:
// - 下载 PDF: /download → 调用 /pdf-en → Puppeteer → 保存到网盘
// - 发送 PDF: /send → 检查网盘 → 有则用，无则调用 /pdf-en 生成
// - 结果: 两个地方使用完全相同的模板和格式 ✅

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
      <p><strong>AluStars</strong></p>
      <p>This is an automated email. Please do not reply directly to this message.</p>
    </div>
  </div>
</body>
</html>
  `
}
