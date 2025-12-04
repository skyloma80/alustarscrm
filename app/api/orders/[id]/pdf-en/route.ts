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

    const companyName = companyConfig?.config_value?.company_name || "Your Company Name"

    const project = Array.isArray(order.projects)
      ? order.projects[0]
      : order.projects

    const customer = Array.isArray(order.customers)
      ? order.customers[0]
      : order.customers

    // Generate HTML for PDF (English)
    const html = generateOrderHTMLEn(order, items || [], project, customer, companyName)

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="order-${order.order_number}-en.html"`,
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

function generateOrderHTMLEn(order: any, items: any[], project: any, customer: any, companyName: string): string {
  const formatDate = (dateString: string) => {
    if (!dateString) return ""
    return new Date(dateString).toLocaleDateString("en-US", {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatCurrency = (amount: number, currency: string) => {
    const symbols: { [key: string]: string } = {
      'CNY': '¥',
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
    }
    return `${symbols[currency] || currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const statusLabels: { [key: string]: string } = {
    draft: "Draft",
    confirmed: "Confirmed",
    in_production: "In Production",
    ready_to_ship: "Ready to Ship",
    shipped: "Shipped",
    delivered: "Delivered",
    completed: "Completed",
    cancelled: "Cancelled",
  }

  const status = order.status || 'draft'
  const statusLabel = statusLabels[status] || status

  const balance = (order.total_amount || 0) - (order.paid_amount || 0)

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sales Order - ${order.order_number}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Helvetica Neue', Arial, sans-serif;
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
      min-width: 120px;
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
      min-width: 140px;
    }
    .total-amount {
      font-size: 16px;
      font-weight: bold;
      color: #1a1a1a;
      min-width: 150px;
      text-align: right;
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
        <div class="company-name">${companyName}</div>
      </div>
      <div>
        <div class="order-title">SALES ORDER</div>
        <div style="margin-top: 5px;">
          <span class="status-badge">${statusLabel}</span>
        </div>
      </div>
    </div>

    <div class="info-section">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">Order No.:</span>
          <span class="info-value">${order.order_number}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Order Date:</span>
          <span class="info-value">${formatDate(order.order_date)}</span>
        </div>
        ${order.expected_delivery_date ? `
        <div class="info-item">
          <span class="info-label">Delivery Date:</span>
          <span class="info-value">${formatDate(order.expected_delivery_date)}</span>
        </div>
        ` : ''}
      </div>
    </div>

    <div class="info-section">
      <div class="section-title">Bill To</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">Customer:</span>
          <span class="info-value">${customer?.name || order.customer_name || '-'}</span>
        </div>
        ${project ? `
        <div class="info-item">
          <span class="info-label">Project:</span>
          <span class="info-value">${project.name || '-'}</span>
        </div>
        ` : ''}
        ${customer?.address ? `
        <div class="info-item" style="grid-column: 1 / -1;">
          <span class="info-label">Address:</span>
          <span class="info-value">${customer.address}${customer.city ? ', ' + customer.city : ''}${customer.country ? ', ' + customer.country : ''}</span>
        </div>
        ` : ''}
      </div>
    </div>

    <div class="info-section">
      <div class="section-title">Trading Terms</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">Incoterm:</span>
          <span class="info-value">${order.incoterm || '-'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Payment Terms:</span>
          <span class="info-value">${order.payment_term || '-'}</span>
        </div>
        ${order.port_of_loading ? `
        <div class="info-item">
          <span class="info-label">Port of Loading:</span>
          <span class="info-value">${order.port_of_loading}</span>
        </div>
        ` : ''}
        ${order.port_of_destination ? `
        <div class="info-item">
          <span class="info-label">Port of Destination:</span>
          <span class="info-value">${order.port_of_destination}</span>
        </div>
        ` : ''}
        ${order.shipping_method ? `
        <div class="info-item">
          <span class="info-label">Shipping Method:</span>
          <span class="info-value">${order.shipping_method}</span>
        </div>
        ` : ''}
      </div>
    </div>

    <div class="section-title">Product Details</div>
    <table>
      <thead>
        <tr>
          <th class="text-center" style="width: 40px;">No.</th>
          <th>Product Name</th>
          <th style="width: 100px;">SKU</th>
          <th style="width: 100px;">Part Number</th>
          <th class="text-right" style="width: 80px;">Quantity</th>
          <th class="text-right" style="width: 120px;">Unit Price</th>
          <th class="text-right" style="width: 120px;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${items.map((item: any, index: number) => `
        <tr>
          <td class="text-center">${index + 1}</td>
          <td>
            ${item.product_name}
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
        <span class="total-label">Total Amount:</span>
        <span class="total-amount">${formatCurrency(order.total_amount || 0, order.currency)}</span>
      </div>
      ${order.paid_amount > 0 ? `
      <div class="total-row">
        <span class="total-label">Paid Amount:</span>
        <span class="total-amount" style="color: #22c55e;">${formatCurrency(order.paid_amount, order.currency)}</span>
      </div>
      <div class="total-row">
        <span class="total-label">Balance:</span>
        <span class="total-amount" style="color: ${balance > 0 ? '#ef4444' : '#22c55e'};">${formatCurrency(balance, order.currency)}</span>
      </div>
      ` : ''}
    </div>

    ${order.notes ? `
    <div class="notes-section">
      <div class="section-title">Notes</div>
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
      ">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>
  `.trim()
}
