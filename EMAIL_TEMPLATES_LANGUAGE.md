# 📧 邮件模板语言配置

## 当前配置状态

| # | 邮件类型 | 语言 | 状态 | 使用场景 |
|---|---------|------|------|---------|
| 1 | **报价邮件** | 🇬🇧 英文 | ✅ 已完成 | 向国际客户发送报价单 |
| 2 | **发货邮件** | 🇬🇧 英文 | ✅ 已完成 | 通知客户货物已发出 |
| 3 | **订单邮件** | 🇨🇳 中文 | ⚠️ 待定 | 订单确认通知 |
| 4 | **RFQ邮件** | 🇨🇳 中文 | ⚠️ 待定 | 向供应商询价 |
| 5 | **询价邮件** | 🇨🇳 中文 | ⚠️ 待定 | 物流/报关/保险询价 |
| 6 | **付款邮件** | 🇨🇳 中文 | ⚠️ 待定 | 应收账款提醒 |

## 📝 已完成的英文模板

### 1. 报价邮件模板 (Quotation Email)

```
Subject: Quotation {quotation_number} - {company_name}

Dear {customer_name},

Thank you for your inquiry. We are pleased to provide you with 
the following quotation based on your requirements:

[Quotation Details]

Payment Terms: 30% deposit, 70% balance before shipment
This quotation is valid for 30 days

Should you have any questions or require further clarification, 
please do not hesitate to contact us. We look forward to working 
with you!

Best regards

{company_name} | Tel: XXX | Email: XXX
```

**配置字段：**
- Email Subject
- Greeting
- Introduction
- Payment Terms
- Validity Period
- Closing Statement
- Signature
- Footer Information

---

### 2. 发货邮件模板 (Shipment Notification)

```
Subject: Shipment Notification - Order {order_number}

Dear {customer_name},

Your order has been shipped!

Tracking Number: {tracking_number}
Carrier: {carrier}
Estimated Delivery: {estimated_delivery}

You can track your shipment at: {tracking_url}

Thank you for your business!

Best regards
```

**配置字段：**
- Email Subject
- Greeting
- Tracking Information
- Signature

**占位符：**
- `{order_number}` - 订单号
- `{customer_name}` - 客户名称
- `{tracking_number}` - 物流单号
- `{carrier}` - 承运商
- `{estimated_delivery}` - 预计到达时间
- `{tracking_url}` - 跟踪链接

---

## 🇨🇳 中文模板列表

### 3. 订单确认邮件 (Order Confirmation)

```
主题: 订单确认 {order_number}

尊敬的{customer_name}，您好！

感谢您的订购！我们已收到您的订单，详情如下：

[订单明细]

预计交货时间：{delivery_date}

如有任何变更或疑问，请及时与我们联系。

谢谢您的信任与支持！

此致
敬礼
```

---

### 4. RFQ邮件 (Request for Quotation)

```
主题: 报价邀请函: {rfq_number}

尊敬的供应商，您好！

我们诚邀您为以下项目提供报价：

[产品列表]

请在截止日期前提供您的最优报价，如有疑问请随时联系我们。

此致敬礼！

期待您的及时回复！如有任何疑问，欢迎随时联系我们。
```

---

### 5. 询价邮件 (Service Inquiry)

```
主题: 询价: {service_type}

您好！我司现有一批货物需要询价，详情如下：

【服务类型】
{service_type}

【货物信息】
起运港：{origin}
目的港：{destination}
货物重量：{weight}
货物体积：{volume}

【报价币种】
{currency}

【特殊要求】
{requirements}

请您根据以上信息提供详细报价。

期待您的回复，谢谢！

此致
敬礼

如有任何疑问，欢迎随时联系我们。
```

---

### 6. 付款提醒邮件 (Payment Reminder)

```
主题: 付款提醒 - 发票 {invoice_number}

尊敬的{customer_name}，您好！

根据我们的记录，以下发票即将/已到期，请您安排付款：

发票号：{invoice_number}
金额：{amount} {currency}
到期日：{due_date}

银行账户信息：
户名：XXX
账号：XXX
开户行：XXX

如已付款，请忽略此邮件。谢谢！

此致
敬礼
```

---

## 💡 语言选择建议

### 使用英文的场景：
✅ **报价邮件** - 国际客户沟通必须专业
✅ **发货邮件** - 物流信息国际通用
✅ **订单邮件** - 如果客户主要是海外客户

### 使用中文的场景：
✅ **RFQ邮件** - 向国内供应商询价
✅ **询价邮件** - 国内物流/报关服务商
✅ **付款邮件** - 国内客户财务沟通

### 双语支持方案（未来）：
- 根据客户语言偏好自动选择模板
- 提供中英文双语模板切换
- 允许为不同客户设置不同语言

---

## 🚀 快速配置

### 配置英文模板
1. 进入用户设置 → 报价邮件
2. 点击"使用默认模板"
3. 自动填充英文模板
4. 保存设置

### 配置中文模板
1. 进入用户设置 → 对应邮件类型
2. 点击"使用默认中文模版"
3. 自动填充中文模板
4. 保存设置

---

## 📊 配置统计

```
✅ 英文模板：2个 (报价、发货)
⚠️ 中文模板：4个 (订单、RFQ、询价、付款)
📦 总计模板：6个
🌐 多语言支持：基础
```

---

## 🔄 模板切换

如果需要将其他模板也改为英文，请按以下优先级：

### 优先级1 - 国际业务
- ✅ 报价邮件 (已完成)
- ✅ 发货邮件 (已完成)
- 订单确认邮件

### 优先级2 - 国内业务
- 付款提醒邮件
- RFQ邮件
- 询价邮件

---

**版本**: v1.1  
**更新日期**: 2024-12-01  
**语言配置**: 中英混合
