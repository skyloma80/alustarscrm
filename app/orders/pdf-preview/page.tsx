"use client"

import { useState } from "react"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function PDFPreviewPage() {
  const [lang, setLang] = useState<'zh' | 'en'>('zh')

  // 示例数据
  const sampleOrder = {
    order_number: "ORD-2024-00001",
    order_date: new Date().toISOString(),
    expected_delivery_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    status: "confirmed",
    currency: "USD",
    incoterm: "FOB",
    port_of_loading: "Shanghai",
    port_of_destination: "Hamburg",
    shipping_method: "Sea Freight",
    payment_term: "T/T 30% deposit, 70% before shipment",
    total_amount: 45800,
    paid_amount: 13740,
    notes: "Please ensure all products are packaged according to export standards.\n\nShipment should be completed before the end of next month.",
  }

  const sampleCustomer = {
    name: "ABC Trading GmbH",
    email: "info@abctrading.de",
    phone: "+49 40 1234567",
    address: "Industriestrasse 123",
    city: "Hamburg",
    country: "Germany",
  }

  const sampleProject = {
    name: "Q4 2024 Equipment Procurement",
    project_number: "PRJ-2024-089",
  }

  const sampleItems = [
    {
      product_name: "Industrial Motor Model XYZ-3000",
      product_name_cn: "工业电机 XYZ-3000型",
      description: "High-efficiency three-phase motor, 380V, 50Hz",
      sku: "MTR-XYZ-3000",
      part_number: "XYZ3000-380-50",
      quantity: 50,
      unit: "pcs",
      unit_price: 450,
      subtotal: 22500,
      currency: "USD",
    },
    {
      product_name: "Bearing Assembly Kit",
      product_name_cn: "轴承组件套装",
      description: "Complete bearing kit including seals and mounting hardware",
      sku: "BRG-ASM-001",
      part_number: "BA-KIT-001",
      quantity: 100,
      unit: "sets",
      unit_price: 125,
      subtotal: 12500,
      currency: "USD",
    },
    {
      product_name: "Control Panel CP-500",
      product_name_cn: "控制面板 CP-500",
      description: "Digital control panel with LCD display and emergency stop",
      sku: "CTL-CP500",
      part_number: "CP500-LCD-ES",
      quantity: 20,
      unit: "pcs",
      unit_price: 540,
      subtotal: 10800,
      currency: "USD",
    },
  ]

  const companyName = lang === 'zh' ? "您的公司名称" : "Your Company Name"

  const generateHTML = (language: 'zh' | 'en') => {
    const formatDate = (dateString: string) => {
      if (!dateString) return ""
      return new Date(dateString).toLocaleDateString(language === 'zh' ? "zh-CN" : "en-US", {
        year: 'numeric',
        month: language === 'zh' ? 'numeric' : 'long',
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
      return `${symbols[currency] || currency} ${amount.toLocaleString(language === 'zh' ? 'zh-CN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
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

    const status = sampleOrder.status
    const statusLabel = statusLabels[status]?.[language] || status

    const t = language === 'zh' ? {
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

    const balance = sampleOrder.total_amount - sampleOrder.paid_amount

    return `
<!DOCTYPE html>
<html lang="${language === 'zh' ? 'zh-CN' : 'en'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t.salesOrder} - ${sampleOrder.order_number}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: ${language === 'zh' ? "'Microsoft YaHei', " : ""}'Helvetica Neue', Arial, sans-serif;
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
      min-width: ${language === 'zh' ? '100px' : '120px'};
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
      min-width: ${language === 'zh' ? '120px' : '140px'};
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
      background-color: #22c55e;
      color: white;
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
        <div class="order-title">${language === 'zh' ? '销售订单' : 'SALES ORDER'}</div>
        <div style="margin-top: 5px;">
          <span class="status-badge">${statusLabel}</span>
        </div>
      </div>
    </div>

    <div class="info-section">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">${t.orderNo}:</span>
          <span class="info-value">${sampleOrder.order_number}</span>
        </div>
        <div class="info-item">
          <span class="info-label">${t.orderDate}:</span>
          <span class="info-value">${formatDate(sampleOrder.order_date)}</span>
        </div>
        <div class="info-item">
          <span class="info-label">${t.deliveryDate}:</span>
          <span class="info-value">${formatDate(sampleOrder.expected_delivery_date)}</span>
        </div>
      </div>
    </div>

    <div class="info-section">
      <div class="section-title">${t.billTo}</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">${language === 'zh' ? '客户名称' : 'Customer'}:</span>
          <span class="info-value">${sampleCustomer.name}</span>
        </div>
        <div class="info-item">
          <span class="info-label">${t.project}:</span>
          <span class="info-value">${sampleProject.name}</span>
        </div>
        <div class="info-item" style="grid-column: 1 / -1;">
          <span class="info-label">${language === 'zh' ? '地址' : 'Address'}:</span>
          <span class="info-value">${sampleCustomer.address}, ${sampleCustomer.city}, ${sampleCustomer.country}</span>
        </div>
      </div>
    </div>

    <div class="info-section">
      <div class="section-title">${t.tradingTerms}</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">${t.incoterm}:</span>
          <span class="info-value">${sampleOrder.incoterm}</span>
        </div>
        <div class="info-item">
          <span class="info-label">${t.paymentTerms}:</span>
          <span class="info-value">${sampleOrder.payment_term}</span>
        </div>
        <div class="info-item">
          <span class="info-label">${t.portOfLoading}:</span>
          <span class="info-value">${sampleOrder.port_of_loading}</span>
        </div>
        <div class="info-item">
          <span class="info-label">${t.portOfDestination}:</span>
          <span class="info-value">${sampleOrder.port_of_destination}</span>
        </div>
        <div class="info-item" style="grid-column: 1 / -1;">
          <span class="info-label">${t.shippingMethod}:</span>
          <span class="info-value">${sampleOrder.shipping_method}</span>
        </div>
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
          <th class="text-right" style="width: 120px;">${t.unitPrice}</th>
          <th class="text-right" style="width: 120px;">${t.subtotal}</th>
        </tr>
      </thead>
      <tbody>
        ${sampleItems.map((item, index) => `
        <tr>
          <td class="text-center">${index + 1}</td>
          <td>
            ${item.product_name}
            ${item.product_name_cn && language === 'zh' ? `<br><small style="color: #666;">${item.product_name_cn}</small>` : ''}
            ${item.description ? `<br><small style="color: #666;">${item.description}</small>` : ''}
          </td>
          <td>${item.sku}</td>
          <td>${item.part_number}</td>
          <td class="text-right">${item.quantity} ${item.unit}</td>
          <td class="text-right">${formatCurrency(item.unit_price, item.currency)}</td>
          <td class="text-right">${formatCurrency(item.subtotal, item.currency)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="total-section">
      <div class="total-row">
        <span class="total-label">${t.totalAmount}:</span>
        <span class="total-amount">${formatCurrency(sampleOrder.total_amount, sampleOrder.currency)}</span>
      </div>
      <div class="total-row">
        <span class="total-label">${t.paidAmount}:</span>
        <span class="total-amount" style="color: #22c55e;">${formatCurrency(sampleOrder.paid_amount, sampleOrder.currency)}</span>
      </div>
      <div class="total-row">
        <span class="total-label">${t.balance}:</span>
        <span class="total-amount" style="color: ${balance > 0 ? '#ef4444' : '#22c55e'};">${formatCurrency(balance, sampleOrder.currency)}</span>
      </div>
    </div>

    <div class="notes-section">
      <div class="section-title">${t.notes}</div>
      <div style="margin-top: 10px; white-space: pre-wrap;">${sampleOrder.notes}</div>
    </div>

    <div class="no-print" style="margin-top: 30px; text-align: center;">
      <button onclick="window.print()" style="
        padding: 10px 20px;
        background-color: #1a1a1a;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
      ">${language === 'zh' ? '打印 / 保存为PDF' : 'Print / Save as PDF'}</button>
    </div>
  </div>
</body>
</html>
    `.trim()
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>PDF 模板预览（带示例数据）</CardTitle>
              <div className="flex gap-2">
                <Button 
                  variant={lang === 'zh' ? 'default' : 'outline'}
                  onClick={() => setLang('zh')}
                >
                  中文版
                </Button>
                <Button 
                  variant={lang === 'en' ? 'default' : 'outline'}
                  onClick={() => setLang('en')}
                >
                  English
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg bg-white">
              <iframe
                srcDoc={generateHTML(lang)}
                className="w-full"
                style={{ height: '800px' }}
                title="PDF Preview"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
