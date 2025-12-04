import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()

    // Load quotation with relations
    const { data: quotation, error: quotationError } = await supabase
      .from("quotations")
      .select(`
        *,
        projects (name, project_number),
        customers (name, email, phone, address, city, country)
      `)
      .eq("id", params.id)
      .single()

    if (quotationError) throw quotationError
    if (!quotation) {
      return NextResponse.json(
        { error: "Quotation not found" },
        { status: 404 }
      )
    }

    // Load quotation items
    const { data: items, error: itemsError } = await supabase
      .from("quotation_items")
      .select("*")
      .eq("quotation_id", params.id)
      .order("sort_order")

    if (itemsError) throw itemsError

    // Load company info from config
    const { data: companyConfig } = await supabase
      .from("app_config")
      .select("config_value")
      .eq("config_key", "company_info")
      .single()

    const companyName = companyConfig?.config_value?.company_name_cn || companyConfig?.config_value?.company_name || "您的公司名称"

    const project = Array.isArray(quotation.projects)
      ? quotation.projects[0]
      : quotation.projects

    const customer = Array.isArray(quotation.customers)
      ? quotation.customers[0]
      : quotation.customers

    // Generate HTML for PDF
    const html = generateQuotationHTML(quotation, items || [], project, customer, companyName)

    // For now, return HTML that can be printed to PDF
    // In production, you would use a library like puppeteer or a service like PDF.co
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html",
        "Content-Disposition": `inline; filename="quotation-${quotation.quotation_number}.html"`,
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

function generateQuotationHTML(quotation: any, items: any[], project: any, customer: any, companyName: string): string {
  const formatDate = (dateString: string) => {
    if (!dateString) return ""
    return new Date(dateString).toLocaleDateString("zh-CN")
  }

  const itemsHTML = items
    .map(
      (item, index) => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${index + 1}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
        <div style="font-weight: 500;">${item.product_name}</div>
        ${item.description ? `<div style="font-size: 12px; color: #6b7280;">SKU: ${item.description}</div>` : ""}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">${item.quantity} ${item.unit || "pcs"}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">${quotation.currency || "USD"} ${item.unit_price.toFixed(2)}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 500;">${quotation.currency || "USD"} ${item.total_price.toFixed(2)}</td>
    </tr>
  `
    )
    .join("")

  return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>报价单 - ${quotation.quotation_number}</title>
  <style>
    @media print {
      body { margin: 0; }
      .no-print { display: none; }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      max-width: 900px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    .header {
      border-bottom: 3px solid #3b82f6;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .company-name {
      font-size: 28px;
      font-weight: bold;
      color: #1f2937;
      margin-bottom: 5px;
    }
    .quotation-title {
      font-size: 24px;
      font-weight: 600;
      margin-bottom: 10px;
    }
    .info-section {
      margin-bottom: 30px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 30px;
      margin-bottom: 30px;
    }
    .info-box {
      background: #f9fafb;
      padding: 20px;
      border-radius: 8px;
    }
    .info-title {
      font-weight: 600;
      margin-bottom: 10px;
      color: #374151;
    }
    .info-item {
      margin-bottom: 8px;
      font-size: 14px;
    }
    .info-label {
      color: #6b7280;
      display: inline-block;
      width: 80px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
    }
    th {
      background: #f3f4f6;
      padding: 12px;
      text-align: left;
      font-weight: 600;
      border-bottom: 2px solid #e5e7eb;
    }
    th:nth-child(3),
    th:nth-child(4),
    th:nth-child(5) {
      text-align: right;
    }
    .summary {
      margin-left: auto;
      width: 300px;
      margin-bottom: 30px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      font-size: 14px;
    }
    .summary-total {
      border-top: 2px solid #1f2937;
      padding-top: 12px;
      margin-top: 12px;
      font-size: 18px;
      font-weight: 600;
    }
    .terms-section {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
    }
    .terms-title {
      font-weight: 600;
      margin-bottom: 10px;
    }
    .terms-content {
      white-space: pre-wrap;
      font-size: 14px;
      line-height: 1.8;
      color: #374151;
    }
    .footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
      text-align: center;
      font-size: 12px;
      color: #6b7280;
    }
    .print-button-container {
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
  </style>
</head>
<body>
  <div class="header">
    <div class="company-name">${companyName}</div>
    <div class="quotation-title">QUOTATION 报价单</div>
    <div style="font-size: 14px; color: #6b7280;">
      报价单号: ${quotation.quotation_number} | 版本: ${quotation.version}
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <div class="info-title">报价信息</div>
      ${project ? `<div class="info-item"><span class="info-label">项目:</span>${project.name} (${project.project_number})</div>` : ""}
      <div class="info-item"><span class="info-label">创建日期:</span>${formatDate(quotation.created_at)}</div>
      ${quotation.expired_at ? `<div class="info-item"><span class="info-label">有效期至:</span>${formatDate(quotation.expired_at)}</div>` : ""}
    </div>

    <div class="info-box">
      <div class="info-title">客户信息</div>
      ${customer ? `
        <div class="info-item"><strong>${customer.name}</strong></div>
        ${customer.email ? `<div class="info-item">${customer.email}</div>` : ""}
        ${customer.phone ? `<div class="info-item">${customer.phone}</div>` : ""}
        ${customer.address ? `<div class="info-item">${customer.address}</div>` : ""}
        ${customer.city && customer.country ? `<div class="info-item">${customer.city}, ${customer.country}</div>` : ""}
      ` : ""}
    </div>
  </div>

  <div class="info-section">
    <table>
      <thead>
        <tr>
          <th style="width: 50px;">#</th>
          <th>产品描述</th>
          <th style="width: 100px;">数量</th>
          <th style="width: 120px;">单价</th>
          <th style="width: 120px;">金额</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
    </table>

    <div class="summary">
      <div class="summary-row">
        <span>小计:</span>
        <span>${quotation.currency || "USD"} ${quotation.total_amount.toFixed(2)}</span>
      </div>
      ${quotation.discount > 0 ? `
        <div class="summary-row">
          <span>折扣:</span>
          <span style="color: #dc2626;">-${quotation.currency || "USD"} ${quotation.discount.toFixed(2)}</span>
        </div>
      ` : ""}
      <div class="summary-row summary-total">
        <span>总计:</span>
        <span>${quotation.currency || "USD"} ${quotation.final_amount.toFixed(2)}</span>
      </div>
    </div>
  </div>

  ${quotation.terms_and_conditions ? `
    <div class="terms-section">
      <div class="terms-title">条款与条件 (Terms & Conditions)</div>
      <div class="terms-content">${quotation.terms_and_conditions}</div>
    </div>
  ` : ""}

  ${quotation.notes ? `
    <div class="terms-section">
      <div class="terms-title">备注 (Notes)</div>
      <div class="terms-content">${quotation.notes}</div>
    </div>
  ` : ""}

  <div class="footer">
    <p>感谢您的业务 | Thank you for your business</p>
    <p>本报价单由 AluStars 系统生成 | Generated by AluStars</p>
  </div>
</body>
</html>
  `
}
