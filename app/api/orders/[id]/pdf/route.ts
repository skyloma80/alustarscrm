import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    // Load order with relations
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(`
        *,
        projects (name, project_number),
        customers (name, email, phone, address, city, country)
      `)
      .eq("id", id)
      .single()

    if (orderError) throw orderError
    if (!order) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      )
    }

    // Load order items
    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", id)
      .order("sort_order")

    if (itemsError) throw itemsError

    // Load company info from config
    const { data: companyConfig } = await supabase
      .from("app_config")
      .select("config_value")
      .eq("config_key", "company_info")
      .single()

    const companyName = companyConfig?.config_value?.company_name_cn || companyConfig?.config_value?.company_name || "您的公司名称"

    const project = Array.isArray(order.projects)
      ? order.projects[0]
      : order.projects

    const customer = Array.isArray(order.customers)
      ? order.customers[0]
      : order.customers

    // Generate HTML for PDF (Chinese)
    const html = generateOrderHTML(order, items || [], project, customer, companyName, 'zh')

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="order-${order.order_number}-zh.html"`,
      },
    })
  } catch (error: any) {
    console.error("Error generating PDF:", error)
    return NextResponse.json(
      { error: error.message || "Failed to generate PDF" },
      { status: 500 }
    )
  }
}

function generateOrderHTML(order: any, items: any[], project: any, customer: any, companyName: string, lang: 'zh' | 'en'): string {
  const formatDate = (dateString: string) => {
    if (!dateString) return ""
    return new Date(dateString).toLocaleDateString(lang === 'zh' ? "zh-CN" : "en-US")
  }

  const formatCurrency = (amount: number, currency: string) => {
    const symbols: { [key: string]: string } = {
      'CNY': '¥',
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
    }
    return `${symbols[currency] || currency} ${amount.toFixed(2)}`
  }

  const statusLabels: { [key: string]: { zh: string, en: string } } = {
    draft: { zh: "草稿", en: "Draft" },
    confirmed: { zh: "已确认", en: "Confirmed" },
    in_production: { zh: "生产中", en: "In Production" },
    ready_to_ship: { zh: "待发货", en: "Ready to Ship" },
    shipped: { zh: "已发货", en: "Shipped" },
    delivered: { zh: "已交付", en: "Delivered" },
    completed: { zh: "已完成", en: "Completed" },
    cancelled: { zh: "已取消", en: "Cancelled" },
  }

  const status = order.status || 'draft'
  const statusLabel = statusLabels[status]?.[lang] || status

  const t = lang === 'zh' ? {
    salesOrder: '销售订单',
    orderNo: '订单号',
    orderDate: '订单日期',
    deliveryDate: '交货日期',
    status: '状态',
    billTo: '客户信息',
    project: '项目',
    tradingTerms: '贸易条款',
    incoterm: 'Incoterm',
    paymentTerms: '付款条款',
    portOfLoading: '装货港',
    portOfDestination: '目的港',
    shippingMethod: '运输方式',
    productDetails: '产品明细',
    no: '序号',
    productName: '产品名称',
    sku: 'SKU',
    partNumber: '型号',
    quantity: '数量',
    unitPrice: '单价',
    subtotal: '小计',
    totalAmount: '订单总额',
    paidAmount: '已付金额',
    balance: '余额',
    notes: '备注',
    company: companyName,
  } : {
    salesOrder: 'Sales Order',
    orderNo: 'Order No',
    orderDate: 'Order Date',
    deliveryDate: 'Delivery Date',
    status: 'Status',
    billTo: 'Bill To',
    project: 'Project',
    tradingTerms: 'Trading Terms',
    incoterm: 'Incoterm',
    paymentTerms: 'Payment Terms',
    portOfLoading: 'Port of Loading',
    portOfDestination: 'Port of Destination',
    shippingMethod: 'Shipping Method',
    productDetails: 'Product Details',
    no: 'No.',
    productName: 'Product Name',
    sku: 'SKU',
    partNumber: 'Part Number',
    quantity: 'Quantity',
    unitPrice: 'Unit Price',
    subtotal: 'Subtotal',
    totalAmount: 'Total Amount',
    paidAmount: 'Paid Amount',
    balance: 'Balance',
    notes: 'Notes',
    company: companyName,
  }

  const balance = (order.total_amount || 0) - (order.paid_amount || 0)

  return `
<!DOCTYPE html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t.salesOrder} - ${order.order_number}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif;
      font-size: 12px;
      line-height: 1.6;
      color: #333;
      padding: 40px;
      background: white;
    }
    .container { max-width: 800px; margin: 0 auto; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 2px solid #333;
    }
    .company-name {
      font-size: 24px;
      font-weight: bold;
      color: #1a1a1a;
    }
    .order-title {
      font-size: 20px;
      font-weight: bold;
      text-align: right;
    }
    .info-section {
      margin-bottom: 20px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
      margin-bottom: 15px;
    }
    .info-item {
      display: flex;
      gap: 8px;
    }
    .info-label {
      font-weight: bold;
      min-width: 100px;
    }
    .info-value {
      color: #555;
    }
    .section-title {
      font-size: 14px;
      font-weight: bold;
      margin: 20px 0 10px 0;
      padding-bottom: 5px;
      border-bottom: 1px solid #ddd;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 15px 0;
    }
    th, td {
      border: 1px solid #ddd;
      padding: 8px;
      text-align: left;
    }
    th {
      background-color: #f8f9fa;
      font-weight: bold;
    }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .total-section {
      margin-top: 20px;
      text-align: right;
    }
    .total-row {
      display: flex;
      justify-content: flex-end;
      gap: 20px;
      padding: 5px 0;
    }
    .total-label {
      font-weight: bold;
      min-width: 120px;
    }
    .total-amount {
      font-size: 16px;
      font-weight: bold;
      color: #1a1a1a;
    }
    .notes-section {
      margin-top: 30px;
      padding: 15px;
      background-color: #f8f9fa;
      border-radius: 4px;
    }
    .status-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: bold;
      background-color: #e3e3e3;
    }
    @media print {
      body { padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="company-name">${t.company}</div>
      </div>
      <div>
        <div class="order-title">${t.salesOrder}</div>
        <div style="margin-top: 5px;">
          <span class="status-badge">${statusLabel}</span>
        </div>
      </div>
    </div>

    <div class="info-section">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">${t.orderNo}:</span>
          <span class="info-value">${order.order_number}</span>
        </div>
        <div class="info-item">
          <span class="info-label">${t.orderDate}:</span>
          <span class="info-value">${formatDate(order.order_date)}</span>
        </div>
        ${order.expected_delivery_date ? `
        <div class="info-item">
          <span class="info-label">${t.deliveryDate}:</span>
          <span class="info-value">${formatDate(order.expected_delivery_date)}</span>
        </div>
        ` : ''}
      </div>
    </div>

    <div class="info-section">
      <div class="section-title">${t.billTo}</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">${lang === 'zh' ? '客户名称' : 'Customer'}:</span>
          <span class="info-value">${customer?.name || order.customer_name || '-'}</span>
        </div>
        ${project ? `
        <div class="info-item">
          <span class="info-label">${t.project}:</span>
          <span class="info-value">${project.name || '-'}</span>
        </div>
        ` : ''}
      </div>
    </div>

    <div class="info-section">
      <div class="section-title">${t.tradingTerms}</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">${t.incoterm}:</span>
          <span class="info-value">${order.incoterm || '-'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">${t.paymentTerms}:</span>
          <span class="info-value">${order.payment_term || '-'}</span>
        </div>
        ${order.port_of_loading ? `
        <div class="info-item">
          <span class="info-label">${t.portOfLoading}:</span>
          <span class="info-value">${order.port_of_loading}</span>
        </div>
        ` : ''}
        ${order.port_of_destination ? `
        <div class="info-item">
          <span class="info-label">${t.portOfDestination}:</span>
          <span class="info-value">${order.port_of_destination}</span>
        </div>
        ` : ''}
        ${order.shipping_method ? `
        <div class="info-item">
          <span class="info-label">${t.shippingMethod}:</span>
          <span class="info-value">${order.shipping_method}</span>
        </div>
        ` : ''}
      </div>
    </div>

    <div class="section-title">${t.productDetails}</div>
    <table>
      <thead>
        <tr>
          <th class="text-center" style="width: 40px;">${t.no}</th>
          <th>${t.productName}</th>
          <th style="width: 100px;">${t.sku}</th>
          <th style="width: 100px;">${t.partNumber}</th>
          <th class="text-right" style="width: 80px;">${t.quantity}</th>
          <th class="text-right" style="width: 100px;">${t.unitPrice}</th>
          <th class="text-right" style="width: 100px;">${t.subtotal}</th>
        </tr>
      </thead>
      <tbody>
        ${items.map((item: any, index: number) => `
        <tr>
          <td class="text-center">${index + 1}</td>
          <td>
            ${item.product_name}
            ${item.product_name_cn && lang === 'zh' ? `<br><small style="color: #666;">${item.product_name_cn}</small>` : ''}
            ${item.description ? `<br><small style="color: #666;">${item.description}</small>` : ''}
          </td>
          <td>${item.sku || '-'}</td>
          <td>${item.part_number || '-'}</td>
          <td class="text-right">${item.quantity} ${item.unit || 'pcs'}</td>
          <td class="text-right">${formatCurrency(item.unit_price, item.currency || order.currency)}</td>
          <td class="text-right">${formatCurrency(item.subtotal, item.currency || order.currency)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="total-section">
      <div class="total-row">
        <span class="total-label">${t.totalAmount}:</span>
        <span class="total-amount">${formatCurrency(order.total_amount || 0, order.currency)}</span>
      </div>
      ${order.paid_amount > 0 ? `
      <div class="total-row">
        <span class="total-label">${t.paidAmount}:</span>
        <span style="color: #22c55e;">${formatCurrency(order.paid_amount, order.currency)}</span>
      </div>
      <div class="total-row">
        <span class="total-label">${t.balance}:</span>
        <span style="color: ${balance > 0 ? '#ef4444' : '#22c55e'};">${formatCurrency(balance, order.currency)}</span>
      </div>
      ` : ''}
    </div>

    ${order.notes ? `
    <div class="notes-section">
      <div class="section-title">${t.notes}</div>
      <div style="margin-top: 10px; white-space: pre-wrap;">${order.notes}</div>
    </div>
    ` : ''}

    <div class="no-print" style="margin-top: 30px; text-align: center;">
      <button onclick="window.print()" style="
        padding: 10px 20px;
        background-color: #1a1a1a;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
      ">${lang === 'zh' ? '打印 / 保存为PDF' : 'Print / Save as PDF'}</button>
    </div>
  </div>
</body>
</html>
  `.trim()
}
