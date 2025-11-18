import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { EmailService } from '@/lib/services/email-service';

// POST /api/purchase-orders/[id]/send-email - 发送PO邮件（生成PDF并发送）
export async function POST(
  request: Request,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 获取PO完整数据
    const { data: po, error: poError } = await supabase
      .from('purchase_orders')
      .select(`
        *,
        projects:project_id (
          project_number,
          name,
          customer_id,
          customer_name
        ),
        suppliers:supplier_id (
          id,
          name,
          name_cn,
          email,
          phone,
          address,
          city,
          country,
          supplier_contacts (
            id,
            name,
            email,
            phone,
            is_primary
          )
        ),
        purchase_order_items (
          *
        )
      `)
      .eq('id', id)
      .single();

    if (poError || !po) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 });
    }

    // 对items按sort_order排序
    if (po.purchase_order_items && Array.isArray(po.purchase_order_items)) {
      po.purchase_order_items.sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0));
    }

    // 获取供应商邮箱
    const supplier = po.suppliers as any;
    let supplierEmail = '';
    
    if (supplier) {
      // 优先使用主要联系人的邮箱
      const primaryContact = supplier.supplier_contacts?.find((c: any) => c.is_primary);
      if (primaryContact?.email) {
        supplierEmail = primaryContact.email;
      } else {
        // 使用第一个有邮箱的联系人
        const contactWithEmail = supplier.supplier_contacts?.find((c: any) => c.email);
        if (contactWithEmail?.email) {
          supplierEmail = contactWithEmail.email;
        } else if (supplier.email) {
          // 最后使用供应商自己的邮箱
          supplierEmail = supplier.email;
        }
      }
    }

    if (!supplierEmail) {
      return NextResponse.json({ error: '供应商邮箱未配置' }, { status: 400 });
    }

    // 生成PDF
    const pdfBuffer = await generatePOPDF(po);

    // 发送邮件
    const emailService = await EmailService.getInstance();
    
    const supplierName = supplier.name_cn || supplier.name || '供应商';
    const poNumber = po.po_number;
    const projectName = (po.projects as any)?.name || '';

    const emailResult = await emailService.sendEmail({
      to: supplierEmail,
      subject: `采购订单 ${poNumber}`,
      html: generateEmailHTML(poNumber, supplierName, projectName),
      attachments: [
        {
          filename: `PO-${poNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    if (!emailResult.success) {
      return NextResponse.json(
        { error: emailResult.error || '发送邮件失败' },
        { status: 500 }
      );
    }

    // 更新PO状态为Sent
    const { error: updateError } = await supabase
      .from('purchase_orders')
      .update({
        status: 'Sent',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) {
      console.error('Error updating PO status:', updateError);
      // 邮件已发送，但状态更新失败，返回警告但不报错
    }

    return NextResponse.json({
      success: true,
      message: '邮件发送成功',
    });
  } catch (error: any) {
    console.error('Error sending PO email:', error);
    return NextResponse.json(
      { error: error.message || '发送邮件时出错' },
      { status: 500 }
    );
  }
}

// 生成PO PDF
async function generatePOPDF(po: any): Promise<Buffer> {
  // 动态导入 puppeteer，避免被打包到客户端 chunk
  const puppeteer = (await import('puppeteer')).default;
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    
    const html = generatePDFHTML(po);
    
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '15mm',
        bottom: '20mm',
        left: '15mm',
      },
    });

    return Buffer.from(pdf) as Buffer;
  } finally {
    await browser.close();
  }
}

// 生成PDF HTML
function generatePDFHTML(po: any): string {
  const supplier = po.suppliers as any;
  const project = po.projects as any;
  const items = po.purchase_order_items || [];
  const buyerDetails = po.buyer_details || {};
  const supplierAddress = po.supplier_address || {};

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('zh-CN');
  };

  const supplierName = supplier?.name_cn || supplier?.name || '';
  const supplierAddr = supplierAddress.address || supplier?.address || '';
  const supplierCity = supplierAddress.city || supplier?.city || '';
  const supplierCountry = supplierAddress.country || supplier?.country || '';
  const supplierAddressFull = [supplierAddr, supplierCity, supplierCountry].filter(Boolean).join(', ');

  const buyerName = buyerDetails.name || '';
  const buyerAddr = buyerDetails.address || '';
  const buyerCity = buyerDetails.city || '';
  const buyerCountry = buyerDetails.country || '';
  const buyerAddressFull = [buyerAddr, buyerCity, buyerCountry].filter(Boolean).join(', ');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Microsoft YaHei', Arial, sans-serif;
          font-size: 12px;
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
          border-bottom: 2px solid #333;
          padding-bottom: 20px;
        }
        .header h1 {
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .header .po-number {
          font-size: 18px;
          font-weight: bold;
        }
        .info-section {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
        }
        .info-box {
          flex: 1;
          padding: 15px;
          border: 1px solid #ddd;
          margin: 0 10px;
        }
        .info-box:first-child {
          margin-left: 0;
        }
        .info-box:last-child {
          margin-right: 0;
        }
        .info-box h3 {
          font-size: 14px;
          font-weight: bold;
          margin-bottom: 10px;
          border-bottom: 1px solid #ddd;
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
          padding: 8px;
          text-align: left;
        }
        table th {
          background-color: #f5f5f5;
          font-weight: bold;
          font-size: 11px;
        }
        table td {
          font-size: 11px;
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
          width: 300px;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 5px 0;
          border-bottom: 1px solid #eee;
        }
        .summary-row.total {
          font-weight: bold;
          font-size: 14px;
          border-top: 2px solid #333;
          border-bottom: 2px solid #333;
          padding: 10px 0;
          margin-top: 10px;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #ddd;
        }
        .footer p {
          margin: 5px 0;
          font-size: 11px;
        }
        .notes {
          margin-top: 20px;
          padding: 10px;
          background-color: #f9f9f9;
          border: 1px solid #ddd;
        }
        .notes h4 {
          font-size: 12px;
          margin-bottom: 5px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>采购订单</h1>
          <div class="po-number">订单号: ${po.po_number}</div>
        </div>

        <div class="info-section">
          <div class="info-box">
            <h3>供应商信息</h3>
            <p><strong>名称:</strong> ${supplierName}</p>
            <p><strong>地址:</strong> ${supplierAddressFull || '-'}</p>
            <p><strong>联系人:</strong> ${po.supplier_contact || '-'}</p>
            <p><strong>电话:</strong> ${supplier?.phone || '-'}</p>
          </div>
          <div class="info-box">
            <h3>买方信息</h3>
            <p><strong>名称:</strong> ${buyerName || '-'}</p>
            <p><strong>地址:</strong> ${buyerAddressFull || '-'}</p>
            <p><strong>项目:</strong> ${project?.name || '-'}</p>
            <p><strong>项目编号:</strong> ${project?.project_number || '-'}</p>
          </div>
        </div>

        <div class="info-section">
          <div class="info-box">
            <p><strong>订单日期:</strong> ${formatDate(po.order_date)}</p>
            <p><strong>预计交货日期:</strong> ${formatDate(po.expected_delivery_date)}</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 5%;">序号</th>
              <th style="width: 15%;">产品名称</th>
              <th style="width: 10%;">SKU</th>
              <th style="width: 10%;">数量</th>
              <th style="width: 8%;">单位</th>
              <th style="width: 12%;">单价</th>
              <th style="width: 15%;">小计</th>
              <th style="width: 25%;">备注</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item: any, index: number) => `
              <tr>
                <td class="text-center">${index + 1}</td>
                <td>${item.product_name || '-'}</td>
                <td>${item.sku || '-'}</td>
                <td class="text-right">${item.quantity || 0}</td>
                <td>${item.unit || 'pcs'}</td>
                <td class="text-right">${formatCurrency(parseFloat(item.unit_cost) || 0)}</td>
                <td class="text-right">${formatCurrency(parseFloat(item.total) || 0)}</td>
                <td>${item.notes || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="summary">
          <div class="summary-row">
            <span>小计:</span>
            <span>${formatCurrency(parseFloat(po.subtotal) || 0)}</span>
          </div>
          <div class="summary-row">
            <span>税率 (${po.tax_rate || 0}%):</span>
            <span>${formatCurrency(parseFloat(po.tax_amount) || 0)}</span>
          </div>
          <div class="summary-row total">
            <span>总计:</span>
            <span>${formatCurrency(parseFloat(po.grand_total) || 0)}</span>
          </div>
        </div>

        ${po.notes ? `
          <div class="notes">
            <h4>备注:</h4>
            <p>${po.notes}</p>
          </div>
        ` : ''}

        <div class="footer">
          <p>此订单由系统自动生成</p>
          <p>生成时间: ${new Date().toLocaleString('zh-CN')}</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

// 生成邮件HTML
function generateEmailHTML(poNumber: string, supplierName: string, projectName: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          font-family: 'Microsoft YaHei', Arial, sans-serif;
          line-height: 1.6;
          color: #333;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          background-color: #f5f5f5;
          padding: 20px;
          text-align: center;
          border-bottom: 2px solid #333;
        }
        .content {
          padding: 20px;
          background-color: #fff;
        }
        .footer {
          margin-top: 20px;
          padding: 10px;
          text-align: center;
          font-size: 12px;
          color: #777;
          border-top: 1px solid #ddd;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>采购订单通知</h1>
        </div>
        
        <div class="content">
          <p>尊敬的${supplierName}，您好！</p>
          
          <p>我们已为您创建了采购订单 <strong>${poNumber}</strong>${projectName ? `（项目：${projectName}）` : ''}。</p>
          
          <p>请查收邮件附件中的PDF格式采购订单，订单详情请参考附件。</p>
          
          <p>如有任何疑问，请随时与我们联系。</p>
          
          <p>此致敬礼！</p>
        </div>
        
        <div class="footer">
          <p>此邮件由系统自动发送，请勿直接回复。</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

