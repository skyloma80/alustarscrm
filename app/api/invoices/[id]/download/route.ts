import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import puppeteer from 'puppeteer'
import { generateFilePathFromDB } from '@/lib/utils/file-paths'

/**
 * GET /api/invoices/[id]/download
 * 生成PI PDF并存储到网盘，同时返回PDF供下载
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: invoiceId } = await params
    const supabase = await createClient()

    // 验证发票存在
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', invoiceId)
      .single()

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: '发票不存在' }, { status: 404 })
    }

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

    // 访问 PI HTML 生成页面
    const htmlUrl = `${puppeteerBaseUrl}/api/invoices/${invoiceId}/html`
    console.log('🔗 PI HTML URL:', htmlUrl)
    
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

    // 保存 PDF 到网盘
    const fileName = `${invoice.invoice_number}.pdf`
    try {
      console.log('📋 开始保存PI PDF到网盘:', {
        invoice_id: invoiceId,
        fileName,
        size: pdfBuffer.length
      })

      // 生成文件路径
      const { path: filePath, error: pathError } = await generateFilePathFromDB({
        scope: 'order',
        refId: invoice.order_id,
        category: 'proforma_invoice',  // 使用配置表中的文档类型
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
            ref_id: invoice.order_id,
            document_type: 'proforma_invoice',  // 使用配置表中的文档类型
            tags: ['pdf', 'pi', invoice.invoice_number]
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
            ref_id: invoice.order_id,
            document_type: 'proforma_invoice',  // 使用配置表中的文档类型
            tags: ['pdf', 'pi', invoice.invoice_number],
            uploaded_by: user.id
          })
        dbError = error
      }

      if (dbError) {
        console.error('❌ 保存文件记录失败:', dbError)
        throw dbError
      }

      console.log(`✅ PI PDF 已保存到网盘: ${filePath}`)
    } catch (saveError: any) {
      console.error('⚠️ 保存PI PDF到网盘失败 (非阻塞):', {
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
    console.error('生成PI PDF失败:', error)
    return NextResponse.json(
      { error: error.message || '生成PDF失败' },
      { status: 500 }
    )
  }
}

/**
 * 生成PI的HTML内容（可用于打印或转换为PDF）
 */
function generatePIHTML(invoice: any): string {
  const customerInfo = invoice.customer_info || {}
  const items = invoice.items || []
  const additionalCharges = invoice.additional_charges || []

  const itemsHTML = items.map((item: any, index: number) => `
    <tr>
      <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">${index + 1}</td>
      <td style="border: 1px solid #ddd; padding: 8px;">${item.product_name}</td>
      <td style="border: 1px solid #ddd; padding: 8px;">${item.sku || '-'}</td>
      <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">${item.quantity}</td>
      <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">$${(item.unit_price || 0).toFixed(2)}</td>
      <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">$${(item.subtotal || 0).toFixed(2)}</td>
    </tr>
  `).join('')

  const chargesHTML = additionalCharges.map((charge: any) => `
    <tr>
      <td colspan="5" style="border: 1px solid #ddd; padding: 8px; text-align: right;">${charge.name}:</td>
      <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">$${(charge.amount || 0).toFixed(2)}</td>
    </tr>
  `).join('')

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${invoice.invoice_number}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 20px;
          color: #333;
        }
        .header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
          border-bottom: 1px solid #000;
          padding-bottom: 20px;
        }
        .company-info {
          flex: 1;
        }
        .invoice-info {
          flex: 1;
          text-align: right;
        }
        h1 {
          margin: 0;
          font-size: 24px;
        }
        .invoice-number {
          font-size: 18px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .info-section {
          margin-bottom: 30px;
        }
        .info-section h3 {
          margin-bottom: 10px;
          font-size: 14px;
          font-weight: bold;
        }
        .info-section p {
          margin: 5px 0;
          font-size: 12px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th {
          border: 1px solid #ddd;
          padding: 10px;
          text-align: left;
          font-weight: bold;
          font-size: 12px;
        }
        td {
          border: 1px solid #ddd;
          padding: 8px;
          font-size: 12px;
        }
        .summary {
          width: 100%;
          margin-top: 20px;
        }
        .summary-row {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 8px;
          font-size: 12px;
        }
        .summary-label {
          width: 200px;
          text-align: right;
          padding-right: 20px;
        }
        .summary-value {
          width: 100px;
          text-align: right;
          font-weight: bold;
        }
        .total-row {
          padding-top: 10px;
          padding-bottom: 10px;
          font-size: 14px;
          font-weight: bold;
        }
        .terms {
          margin-top: 30px;
          font-size: 11px;
        }
        .terms h3 {
          font-size: 12px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .terms p {
          margin: 5px 0;
        }
        .bank-info {
          margin-top: 30px;
          font-size: 11px;
        }
        .bank-info h3 {
          font-size: 12px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .bank-info p {
          margin: 5px 0;
        }
        @media print {
          body { margin: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <!-- 页眉 -->
      <div class="header">
        <div class="company-info">
          <h1>CHONGQING WEDO CO.,LTD</h1>
          <p style="margin: 5px 0; font-size: 12px;">
            #33-1-5-2, No.123, Tongxing North Road<br>
            Tongjiaxi Town, Beibei District, Chongqing, China<br>
            Tel: +86-23-63214167 | Mob: +86 159 2335 4664
          </p>
        </div>
        <div class="invoice-info">
          <div class="invoice-number">PROFORMA INVOICE</div>
          <p style="margin: 5px 0; font-size: 12px;">
            <strong>Invoice No:</strong> ${invoice.invoice_number}<br>
            <strong>Date:</strong> ${invoice.invoice_date}<br>
            <strong>Due Date:</strong> ${invoice.due_date || '-'}
          </p>
        </div>
      </div>

      <!-- 买方信息 -->
      <div class="info-section">
        <h3>BILL TO:</h3>
        <p><strong>${customerInfo.name || '-'}</strong></p>
        <p>${customerInfo.address || '-'}</p>
        <p>Contact: ${customerInfo.contact_person || '-'}</p>
        <p>Phone: ${customerInfo.phone || '-'}</p>
      </div>

      <!-- 产品明细 -->
      <table>
        <thead>
          <tr>
            <th style="width: 5%;">S/N</th>
            <th style="width: 35%;">Product Description</th>
            <th style="width: 15%;">SKU</th>
            <th style="width: 10%;">Qty</th>
            <th style="width: 15%;">Unit Price</th>
            <th style="width: 20%;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHTML}
        </tbody>
      </table>

      <!-- 费用汇总 -->
      <div class="summary">
        <div class="summary-row">
          <div class="summary-label">Subtotal:</div>
          <div class="summary-value">$${(invoice.subtotal || 0).toFixed(2)}</div>
        </div>
        ${invoice.tax_amount > 0 ? `
          <div class="summary-row">
            <div class="summary-label">Tax:</div>
            <div class="summary-value">$${(invoice.tax_amount || 0).toFixed(2)}</div>
          </div>
        ` : ''}
        ${chargesHTML ? `
          <div class="summary-row">
            ${chargesHTML}
          </div>
        ` : ''}
        <div class="summary-row total-row">
          <div class="summary-label">TOTAL:</div>
          <div class="summary-value">$${(invoice.total_amount || 0).toFixed(2)}</div>
        </div>
      </div>

      <!-- 贸易条款 -->
      <div class="terms">
        <h3>Terms & Conditions:</h3>
        <p><strong>Incoterm:</strong> ${invoice.incoterm || '-'}</p>
        <p><strong>Delivery Terms:</strong> ${invoice.delivery_terms || '-'}</p>
        <p><strong>Payment Terms:</strong> ${invoice.payment_terms || '-'}</p>
        <p><strong>Currency:</strong> ${invoice.currency || 'USD'}</p>
      </div>

      <!-- 银行信息 -->
      <div class="bank-info">
        <h3>REMITTANCE INSTRUCTIONS:</h3>
        <p><strong>Beneficiary Name:</strong> CHONGQING WEDO CO.,LTD</p>
        <p><strong>Account Number:</strong> 113070692357</p>
        <p><strong>Beneficiary Bank:</strong> BANK OF CHINA JIANGBEI SUB-BRANCH CHONGQING</p>
        <p><strong>Address:</strong> 18 JIANXIN NORTH ROAD, JIANGBEI DISTRICT 400020 CHONGQING CHINA</p>
        <p><strong>SWIFT:</strong> BKCHCNBJ59A</p>
        <p><strong>Intermediary Bank:</strong> BANK OF CHINA NEW YORK NY</p>
        <p><strong>Intermediary SWIFT:</strong> BKCHUS33</p>
      </div>

      <!-- 备注 -->
      ${invoice.notes ? `
        <div class="terms" style="margin-top: 20px;">
          <h3>Notes:</h3>
          <p>${invoice.notes}</p>
        </div>
      ` : ''}
    </body>
    </html>
  `
}
