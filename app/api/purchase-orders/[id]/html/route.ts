import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/purchase-orders/[id]/html
 * 生成采购订单的HTML内容（供Puppeteer访问）
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient();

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
          country
        ),
        rfqs:rfq_id (
          rfq_number
        ),
        purchase_order_items (
          *
        )
      `)
      .eq('id', id)
      .maybeSingle();

    if (poError || !po) {
      return NextResponse.json({ error: '采购订单不存在' }, { status: 404 });
    }

    // 对items按sort_order排序
    if (po.purchase_order_items && Array.isArray(po.purchase_order_items)) {
      po.purchase_order_items.sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0));
    }

    // 生成HTML
    const html = generatePurchaseOrderHTML(po);

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    });
  } catch (error: any) {
    console.error('生成采购订单HTML失败:', error);
    return NextResponse.json(
      { error: error.message || '生成HTML失败' },
      { status: 500 }
    );
  }
}

// 生成采购订单HTML
function generatePurchaseOrderHTML(po: any): string {
  const supplier = po.suppliers as any;
  const project = po.projects as any;
  const items = po.purchase_order_items || [];
  const buyerDetails = po.buyer_details || {};
  const supplierAddress = po.supplier_address || {};

  const formatCurrency = (amount: number) => {
    const currencySymbols: Record<string, string> = {
      'CNY': '¥',
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥',
    };
    const symbol = currencySymbols[po.currency] || po.currency;
    return `${symbol}${amount.toFixed(2)}`;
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

  // 买方信息
  const buyerName = buyerDetails.name || 'CHONGQING WEDO CO.,LTD';
  const buyerAddr = buyerDetails.address || '';
  const buyerCity = buyerDetails.city || '';
  const buyerCountry = buyerDetails.country || '';
  const buyerAddressFull = [buyerAddr, buyerCity, buyerCountry].filter(Boolean).join(', ');
  
  // 处理备注
  let displayNotes = po.notes || '';
  if (displayNotes) {
    displayNotes = displayNotes.replace(/由RFQ.*?自动生成\s*/g, '');
    displayNotes = displayNotes.replace(/采购方案：[^\n]*\n?/g, '');
    displayNotes = displayNotes.replace(/^[A-Z\u4e00-\u9fa5]+:\s+.+?(报价|价格优势).*$/gm, '');
    displayNotes = displayNotes.replace(/\n{3,}/g, '\n\n').trim();
  }

  const statusLabels: Record<string, string> = {
    draft: '草稿',
    sent: '已发送',
    confirmed: '已确认',
    received: '已收货',
    cancelled: '已取消',
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>采购订单 - ${po.po_number}</title>
      <style>
        @media print {
          body { margin: 0; }
        }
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
          padding: 40px;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 3px solid #3b82f6;
          padding-bottom: 20px;
        }
        .header h1 {
          font-size: 28px;
          font-weight: bold;
          margin-bottom: 10px;
          color: #1f2937;
        }
        .header .po-number {
          font-size: 20px;
          font-weight: bold;
          color: #3b82f6;
          margin-bottom: 5px;
        }
        .header .status {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 500;
          background: #f3f4f6;
          color: #374151;
        }
        .info-section {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 30px;
        }
        .info-box {
          padding: 15px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          background: #f9fafb;
        }
        .info-box h3 {
          font-size: 14px;
          font-weight: bold;
          margin-bottom: 10px;
          color: #1f2937;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 5px;
        }
        .info-box p {
          margin: 5px 0;
          font-size: 11px;
          color: #374151;
        }
        .info-box strong {
          color: #1f2937;
          font-weight: 600;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          border: 1px solid #e5e7eb;
        }
        table th,
        table td {
          border: 1px solid #e5e7eb;
          padding: 10px;
          text-align: left;
        }
        table th {
          background-color: #f3f4f6;
          font-weight: bold;
          font-size: 11px;
          color: #374151;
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
          width: 350px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 15px;
          background: #f9fafb;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid #e5e7eb;
          font-size: 12px;
        }
        .summary-row:last-child {
          border-bottom: none;
        }
        .summary-row.total {
          font-weight: bold;
          font-size: 16px;
          border-top: 2px solid #1f2937;
          border-bottom: none;
          padding-top: 12px;
          margin-top: 8px;
          color: #1f2937;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
        }
        .footer p {
          margin: 5px 0;
          font-size: 11px;
          color: #6b7280;
        }
        .notes {
          margin-top: 20px;
          padding: 15px;
          background-color: #fef3c7;
          border: 1px solid #fbbf24;
          border-radius: 8px;
        }
        .notes h4 {
          font-size: 12px;
          margin-bottom: 8px;
          color: #92400e;
          font-weight: 600;
        }
        .notes p {
          font-size: 11px;
          color: #78350f;
          white-space: pre-wrap;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>采购订单 / Purchase Order</h1>
        <div class="po-number">${po.po_number}</div>
        <div class="status">${statusLabels[po.status] || po.status}</div>
      </div>

      <div class="info-section">
        <div class="info-box">
          <h3>供应商信息 (Supplier)</h3>
          <p><strong>名称:</strong> ${supplierName}</p>
          <p><strong>地址:</strong> ${supplierAddressFull || '-'}</p>
          <p><strong>联系人:</strong> ${po.supplier_contact || '-'}</p>
          <p><strong>电话:</strong> ${supplier?.phone || '-'}</p>
        </div>
        <div class="info-box">
          <h3>买方信息 (Buyer)</h3>
          <p><strong>名称:</strong> ${buyerName}</p>
          <p><strong>地址:</strong> ${buyerAddressFull || '-'}</p>
          <p><strong>项目:</strong> ${project?.name || '-'}</p>
          <p><strong>项目编号:</strong> ${project?.project_number || '-'}</p>
        </div>
      </div>

      <div class="info-section">
        <div class="info-box">
          <p><strong>订单日期:</strong> ${formatDate(po.order_date)}</p>
          <p><strong>预计交货日期:</strong> ${formatDate(po.expected_delivery_date)}</p>
          <p><strong>创建时间:</strong> ${formatDate(po.created_at)}</p>
        </div>
        ${po.rfq_id && po.rfqs ? `
        <div class="info-box">
          <h3>来源信息 (Source)</h3>
          <p><strong>来源RFQ:</strong> ${po.rfqs.rfq_number}</p>
          <p style="font-size: 10px; color: #6b7280; margin-top: 5px;">此订单由RFQ询价系统生成</p>
        </div>
        ` : `
        <div class="info-box">
          <p><strong>采购类型:</strong> 直接采购</p>
        </div>
        `}
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 5%;">No.</th>
            <th style="width: 25%;">Product Name</th>
            <th style="width: 10%;">SKU</th>
            <th style="width: 8%;">Qty</th>
            <th style="width: 8%;">Unit</th>
            <th style="width: 12%;">Unit Price</th>
            <th style="width: 12%;">Subtotal</th>
            <th style="width: 20%;">Remarks</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item: any, index: number) => `
            <tr>
              <td class="text-center">${index + 1}</td>
              <td>${item.product_name || '-'}</td>
              <td>${item.sku || '-'}</td>
              <td class="text-right">${item.quantity || 0}</td>
              <td class="text-center">${item.unit || 'pcs'}</td>
              <td class="text-right">${formatCurrency(parseFloat(item.unit_cost) || 0)}</td>
              <td class="text-right"><strong>${formatCurrency(parseFloat(item.total) || 0)}</strong></td>
              <td>${item.notes || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="summary">
        <div class="summary-row">
          <span>Subtotal:</span>
          <span>${formatCurrency(parseFloat(po.subtotal) || 0)}</span>
        </div>
        <div class="summary-row">
          <span>Tax (${po.tax_rate || 0}%):</span>
          <span>${formatCurrency(parseFloat(po.tax_amount) || 0)}</span>
        </div>
        <div class="summary-row total">
          <span>TOTAL:</span>
          <span>${formatCurrency(parseFloat(po.grand_total) || 0)}</span>
        </div>
      </div>

      ${displayNotes ? `
        <div class="notes">
          <h4>📝 Notes / 备注:</h4>
          <p>${displayNotes}</p>
        </div>
      ` : ''}

      <div class="footer">
        <p>Generated by AluStars CRM System | 由 AluStars 系统生成</p>
        <p>${new Date().toLocaleString('zh-CN')}</p>
      </div>
    </body>
    </html>
  `;
}
