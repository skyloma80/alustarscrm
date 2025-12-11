import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/purchase-orders/[id]/pdf - 生成采购订单PDF（用于浏览器打印）
export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;

  try {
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

    if (poError) {
      console.error('Error fetching PO:', poError);
      throw poError;
    }

    if (!po) {
      return NextResponse.json({ error: '采购订单不存在' }, { status: 404 });
    }

    // 对items按sort_order排序
    if (po.purchase_order_items && Array.isArray(po.purchase_order_items)) {
      po.purchase_order_items.sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0));
    }

    // 生成PDF HTML
    const html = generatePDFHTML(po);

    // 返回HTML供浏览器打印
    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html',
        'Content-Disposition': `inline; filename="PO-${po.po_number}.html"`,
      },
    });
  } catch (error: any) {
    console.error('Error generating PDF:', error);
    return NextResponse.json(
      { error: error.message || '生成PDF失败' },
      { status: 500 }
    );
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

  // 买方信息：优先使用buyer_details，如果为空则使用默认公司信息
  const buyerName = buyerDetails.name || 'AluStars';
  const buyerAddr = buyerDetails.address || '';
  const buyerCity = buyerDetails.city || '';
  const buyerCountry = buyerDetails.country || '';
  const buyerAddressFull = [buyerAddr, buyerCity, buyerCountry].filter(Boolean).join(', ');
  
  // 处理备注：过滤掉系统内部生成的信息
  let displayNotes = po.notes || '';
  if (displayNotes) {
    // 移除"由RFQ...自动生成"相关的行
    displayNotes = displayNotes.replace(/由RFQ.*?自动生成\s*/g, '');
    // 移除"采购方案："开头的行
    displayNotes = displayNotes.replace(/采购方案：[^\n]*\n?/g, '');
    // 移除产品比价分析信息（格式：产品名: 供应商对产品报价...）
    displayNotes = displayNotes.replace(/^[A-Z\u4e00-\u9fa5]+:\s+.+?(报价|价格优势).*$/gm, '');
    // 清理多余的空行
    displayNotes = displayNotes.replace(/\n{3,}/g, '\n\n').trim();
  }

  const statusLabels: Record<string, string> = {
    Draft: '草稿',
    Sent: '已发送',
    Confirmed: '已确认',
    Processing: '处理中',
    Shipped: '已发货',
    Delivered: '已交付',
    Completed: '已完成',
    Cancelled: '已取消',
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>采购订单 - ${po.po_number}</title>
      <style>
        /* ====== A4 纸张配置 ====== */
        @page {
          size: A4;
          margin: 15mm 10mm;
        }

        /* ====== 打印专用样式 ====== */
        @media print {
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          
          body {
            margin: 0 !important;
            padding: 0 !important;
            width: 210mm !important;
            min-height: 297mm;
          }
          
          .no-print {
            display: none !important;
          }
          
          /* 分页控制 */
          .page-break {
            page-break-after: always;
          }
          
          /* 避免表格跨页断裂 */
          table {
            page-break-inside: auto;
          }
          
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          
          thead {
            display: table-header-group;
          }
          
          /* 标题不孤立 */
          h1, h2, h3, h4 {
            page-break-after: avoid;
          }
          
          /* 优化字体 */
          body {
            font-size: 10pt !important;
          }
        }

        /* ====== 基础样式 ====== */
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
          padding: 20px;
          max-width: 900px;
          margin: 0 auto;
          background: white;
        }
        .no-print {
          position: sticky;
          top: 0;
          background: white;
          padding: 15px 0;
          margin-bottom: 20px;
          border-bottom: 2px solid #e5e7eb;
          z-index: 100;
          display: flex;
          gap: 15px;
          align-items: center;
        }
        .print-button {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          transition: all 0.2s;
        }
        .print-button:hover {
          background: #2563eb;
          box-shadow: 0 4px 8px rgba(0,0,0,0.15);
        }
        .print-hint {
          color: #6b7280;
          font-size: 14px;
          flex: 1;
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
      <div class="no-print">
        <button class="print-button" onclick="window.print()">🖨️ 打印 / 保存为PDF</button>
        <span class="print-hint">
          💡 打印提示：点击按钮 → 目标打印机选择"另存为PDF" → 纸张选择"A4" → 保存
        </span>
      </div>

      <div class="header">
        <h1>采购订单</h1>
        <div class="po-number">订单号: ${po.po_number}</div>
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
            <th style="width: 5%;">序号</th>
            <th style="width: 20%;">产品名称</th>
            <th style="width: 10%;">SKU</th>
            <th style="width: 8%;">数量</th>
            <th style="width: 8%;">单位</th>
            <th style="width: 12%;">单价</th>
            <th style="width: 12%;">小计</th>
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

      ${displayNotes ? `
        <div class="notes">
          <h4>📝 备注 (Notes):</h4>
          <p>${displayNotes}</p>
        </div>
      ` : ''}

      <div class="footer">
        <p>此订单由 AluStars 系统生成 | Generated by AluStars</p>
        <p>生成时间: ${new Date().toLocaleString('zh-CN')}</p>
      </div>
    </body>
    </html>
  `;
}
