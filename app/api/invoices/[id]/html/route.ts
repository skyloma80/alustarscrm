import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/invoices/[id]/html
 * 生成PI的HTML内容，供Puppeteer转换为PDF
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: invoiceId } = await params
    const supabase = await createClient()

    // 获取发票信息
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', invoiceId)
      .single()

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: '发票不存在' }, { status: 404 })
    }

    // 生成HTML
    const html = generatePIHTML(invoice)

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    })
  } catch (error: any) {
    console.error('生成PI HTML失败:', error)
    return NextResponse.json(
      { error: error.message || '生成HTML失败' },
      { status: 500 }
    )
  }
}

/**
 * 生成PI的HTML内容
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
    <div class="summary-row">
      <div class="summary-label">${charge.name}:</div>
      <div class="summary-value">$${(charge.amount || 0).toFixed(2)}</div>
    </div>
  `).join('')

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${invoice.invoice_number}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: Arial, sans-serif;
          color: #333;
          line-height: 1.6;
        }
        .container {
          max-width: 900px;
          margin: 0 auto;
          padding: 40px 20px;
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
          margin-bottom: 5px;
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
        .info-grid {
          display: flex;
          gap: 40px;
          margin-bottom: 30px;
        }
        .info-grid > div {
          flex: 1;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          font-size: 12px;
        }
        th {
          border: 1px solid #ddd;
          padding: 10px;
          text-align: left;
          font-weight: bold;
        }
        td {
          border: 1px solid #ddd;
          padding: 8px;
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
          .container { padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="container">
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
        <div class="info-grid">
          <div class="info-section">
            <h3>BILL TO:</h3>
            <p><strong>${customerInfo.name || '-'}</strong></p>
            <p>${customerInfo.address || '-'}</p>
            <p>Phone: ${customerInfo.phone || '-'}</p>
          </div>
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
            ${chargesHTML}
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
      </div>
    </body>
    </html>
  `
}
