import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { EmailService } from '@/lib/services/email-service'

/**
 * POST /api/invoices/[id]/send - 发送发票给客户
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const body = await request.json()
    const { recipientEmail, ccEmails = [], subject, message } = body

    // 验证必填字段
    if (!recipientEmail) {
      return NextResponse.json({ error: '缺少收件人邮箱' }, { status: 400 })
    }

    // 1. 获取发票详情
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select(`
        *,
        orders (
          order_number,
          customer_id,
          customers (name, email, contact_person)
        )
      `)
      .eq('id', id)
      .single()

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: '发票不存在' }, { status: 404 })
    }

    // 2. 准备邮件内容
    const invoiceTypeName = invoice.invoice_type === 'proforma' ? '形式发票' : '商业发票'
    const customerName = invoice.customer_info?.name || invoice.orders?.customers?.name || '尊敬的客户'
    
    const emailSubject = subject || `${invoiceTypeName}: ${invoice.invoice_number}`
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto;">
        <h2 style="color: #333;">您好，${customerName}</h2>
        
        <p>${message || `感谢您的订单！请查收我们为您准备的${invoiceTypeName}。`}</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; margin: 20px 0; border-radius: 5px;">
          <h3 style="margin-top: 0; color: #555;">发票信息</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0;"><strong>发票号:</strong></td>
              <td style="padding: 8px 0;">${invoice.invoice_number}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>发票日期:</strong></td>
              <td style="padding: 8px 0;">${invoice.invoice_date}</td>
            </tr>
            ${invoice.due_date ? `
            <tr>
              <td style="padding: 8px 0;"><strong>到期日:</strong></td>
              <td style="padding: 8px 0;">${invoice.due_date}</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 8px 0;"><strong>金额:</strong></td>
              <td style="padding: 8px 0;"><strong style="font-size: 18px; color: #2563eb;">${invoice.currency} ${invoice.total_amount.toFixed(2)}</strong></td>
            </tr>
            ${invoice.incoterm ? `
            <tr>
              <td style="padding: 8px 0;"><strong>贸易条款:</strong></td>
              <td style="padding: 8px 0;">${invoice.incoterm}</td>
            </tr>
            ` : ''}
            ${invoice.payment_terms ? `
            <tr>
              <td style="padding: 8px 0;"><strong>付款条款:</strong></td>
              <td style="padding: 8px 0;">${invoice.payment_terms}</td>
            </tr>
            ` : ''}
          </table>
        </div>
        
        ${invoice.items && invoice.items.length > 0 ? `
        <h3 style="color: #555;">产品明细</h3>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <thead>
            <tr style="background-color: #f0f0f0;">
              <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">产品名称</th>
              <th style="padding: 10px; text-align: center; border: 1px solid #ddd;">数量</th>
              <th style="padding: 10px; text-align: right; border: 1px solid #ddd;">单价</th>
              <th style="padding: 10px; text-align: right; border: 1px solid #ddd;">小计</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items.map((item: any) => `
              <tr>
                <td style="padding: 10px; border: 1px solid #ddd;">
                  ${item.product_name}
                  ${item.sku ? `<br/><small style="color: #666;">SKU: ${item.sku}</small>` : ''}
                </td>
                <td style="padding: 10px; text-align: center; border: 1px solid #ddd;">${item.quantity} ${item.unit || 'pcs'}</td>
                <td style="padding: 10px; text-align: right; border: 1px solid #ddd;">${invoice.currency} ${item.unit_price.toFixed(2)}</td>
                <td style="padding: 10px; text-align: right; border: 1px solid #ddd;">${invoice.currency} ${item.subtotal.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background-color: #f9f9f9; font-weight: bold;">
              <td colspan="3" style="padding: 10px; text-align: right; border: 1px solid #ddd;">总计:</td>
              <td style="padding: 10px; text-align: right; border: 1px solid #ddd;">${invoice.currency} ${invoice.total_amount.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
        ` : ''}
        
        ${invoice.notes ? `
        <div style="margin-top: 20px; padding: 15px; background-color: #fffbeb; border-left: 4px solid #fbbf24; border-radius: 4px;">
          <strong>备注:</strong><br/>
          ${invoice.notes.replace(/\n/g, '<br/>')}
        </div>
        ` : ''}
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 14px;">
          <p>如有任何疑问，请随时与我们联系。</p>
          <p>此致敬礼！</p>
          <p><strong>Alustars</strong></p>
        </div>
      </div>
    `

    // 3. 发送邮件
    const emailService = await EmailService.getInstance()
    const emailResult = await emailService.sendEmail({
      to: recipientEmail,
      subject: emailSubject,
      html: emailHtml
    })

    if (!emailResult.success) {
      return NextResponse.json({
        error: '发送邮件失败',
        details: emailResult.error
      }, { status: 500 })
    }

    // 4. 更新发票状态为"已发送"
    await supabase
      .from('invoices')
      .update({ status: 'sent' })
      .eq('id', id)

    return NextResponse.json({
      success: true,
      message: `${invoiceTypeName}已成功发送至 ${recipientEmail}`
    })
  } catch (error) {
    console.error('发送发票失败:', error)
    return NextResponse.json({ error: '发送发票失败' }, { status: 500 })
  }
}
