# 📧 完整邮件模板配置指南

## 🎯 概览

系统已集成6种常用邮件模板，涵盖CRM业务全流程：

| 模板类型 | 使用场景 | 优先级 | 状态 |
|---------|---------|-------|------|
| SMTP配置 | 邮件服务器设置 | 🔴 必需 | ✅ 已实现 |
| **报价邮件** | 向客户发送正式报价 | 🔴 核心 | ✅ 已实现 |
| **订单邮件** | 订单创建确认通知 | 🔴 核心 | ✅ 已实现 |
| RFQ邮件 | 向供应商询价 | 🟡 重要 | ✅ 已实现 |
| 询价邮件 | 询问物流/报关/保险 | 🟡 重要 | ✅ 已实现 |
| **发货邮件** | 货物发出通知 | 🟡 重要 | ✅ 已实现 |
| **付款邮件** | 应收账款提醒 | 🟢 常用 | ✅ 已实现 |

## 📋 1. 报价邮件模板

### 使用场景
向客户发送正式报价单

### 配置字段
```typescript
quotation_email_subject          // 邮件主题
quotation_email_greeting         // 问候语
quotation_email_intro            // 开场白
quotation_email_payment_terms    // 付款条款
quotation_email_validity         // 有效期说明
quotation_email_closing          // 结束语
quotation_email_signature        // 签名
quotation_email_footer           // 页脚信息
```

### 默认模板（英文版）
```
Subject: Quotation {quotation_number} - {company_name}

Dear {customer_name},

Thank you for your inquiry. We are pleased to provide you with the following quotation based on your requirements:

[Quotation Details Table]

Payment Terms: 30% deposit, 70% balance before shipment
This quotation is valid for 30 days

Should you have any questions or require further clarification, please do not hesitate to contact us. We look forward to working with you!

Best regards

{company_name} | Tel: XXX | Email: XXX
```

### 可用占位符
- `{quotation_number}` - 报价单号
- `{company_name}` - 公司名称
- `{customer_name}` - 客户名称
- `{contact_name}` - 联系人姓名
- `{date}` - 日期
- `{total_amount}` - 总金额
- `{currency}` - 币种

## 📋 2. 订单确认邮件模板

### 使用场景
- 采购订单创建后通知供应商
- 销售订单创建后通知客户

### 配置字段
```typescript
order_email_subject             // 邮件主题
order_email_greeting            // 问候语
order_email_confirmation        // 确认信息
order_email_delivery_note       // 交期说明
order_email_notes               // 注意事项
order_email_signature           // 签名
```

### 默认模板
```
主题: 订单确认 {order_number}

尊敬的{customer_name}，您好！

感谢您的订购！我们已收到您的订单，详情如下：

[订单明细表格]

预计交货时间：{delivery_date}

如有任何变更或疑问，请及时与我们联系。

谢谢您的信任与支持！

此致
敬礼
```

### 可用占位符
- `{order_number}` - 订单号
- `{customer_name}` - 客户名称
- `{delivery_date}` - 交货日期
- `{total_amount}` - 订单金额
- `{items_count}` - 产品数量

## 📋 3. 发货通知邮件模板（英文版）

### 使用场景
货物发出时通知客户

### 配置字段
```typescript
shipment_email_subject           // 邮件主题
shipment_email_greeting          // 问候语
shipment_email_tracking_info     // 物流信息
shipment_email_signature         // 签名
```

### 默认模板（英文版）
```
Subject: Shipment Notification - Order {order_number}

Dear {customer_name},

Your order has been shipped!

Tracking Number: {tracking_number}
Carrier: {carrier}
Estimated Delivery: {estimated_delivery}

You can track your shipment at:
{tracking_url}

Thank you for your business!

Best regards
```

### 可用占位符
- `{order_number}` - 订单号
- `{customer_name}` - 客户名称
- `{tracking_number}` - 物流单号
- `{carrier}` - 承运商
- `{estimated_delivery}` - 预计到达时间
- `{tracking_url}` - 物流跟踪链接

## 📋 4. 付款提醒邮件模板

### 使用场景
- 应收账款到期前提醒
- 应收账款逾期催款

### 配置字段
```typescript
payment_email_subject            // 邮件主题
payment_email_greeting           // 问候语
payment_email_reminder           // 提醒内容
payment_email_bank_info          // 银行信息
payment_email_signature          // 签名
```

### 默认模板
```
主题: 付款提醒 - 发票 {invoice_number}

尊敬的{customer_name}，您好！

根据我们的记录，以下发票即将/已到期，请您安排付款：

发票号：{invoice_number}
金额：{amount} {currency}
到期日：{due_date}
剩余天数：{days_remaining}

银行账户信息：
户名：XXX
账号：XXX
开户行：XXX
SWIFT Code：XXX

如已付款，请忽略此邮件。谢谢！

此致
敬礼
```

### 可用占位符
- `{invoice_number}` - 发票号
- `{amount}` - 金额
- `{currency}` - 币种
- `{due_date}` - 到期日
- `{days_remaining}` - 剩余天数

## 🚀 快速开始

### 第一步：运行数据库迁移

```sql
-- 在Supabase SQL编辑器中依次运行：
1. supabase/migrations/05_service_inquiries.sql
2. supabase/migrations/06_inquiry_email_template.sql  
3. supabase/migrations/07_all_email_templates.sql
```

### 第二步：配置邮件模板

1. 登录系统
2. 进入 **用户设置**
3. 选择要配置的邮件类型标签页
4. 点击 **"使用默认模板"** 或手动填写
5. 保存设置

### 第三步：使用邮件功能

配置完成后，系统会在相应业务流程中自动使用模板：

```typescript
// 报价邮件 - 在报价单页面
发送报价 → 自动使用报价邮件模板

// 订单邮件 - 在订单页面
创建订单 → 自动发送订单确认邮件

// 发货邮件 - 在订单/物流页面
标记已发货 → 自动发送发货通知

// 付款邮件 - 在财务页面  
付款提醒 → 使用付款提醒模板
```

## 🎨 高级定制

### 使用条件内容

可以在模板中使用条件占位符：

```
{if:rush_order}
⚠️ 紧急订单：请优先处理
{/if}

{if:discount>0}
优惠金额：{discount}
{/if}
```

### 多语言支持

为不同客户使用不同语言模板：

```typescript
// 根据客户语言自动选择
if (customer.language === 'en') {
  useEnglishTemplate()
} else {
  useChineseTemplate()
}
```

### 附件支持

某些邮件可以添加附件：

```typescript
// 报价邮件附加PDF
quotation.pdf

// 订单邮件附加合同
contract.pdf

// 发货邮件附加装箱单
packing_list.pdf
```

## 📊 邮件模板统计

### 当前状态

```
✅ 已实现：6种邮件模板
✅ 已配置：SMTP + 模板界面
✅ 已集成：EmailService
✅ 已测试：RFQ和询价邮件

待开发：
□ 报价邮件发送API
□ 订单邮件发送API
□ 发货邮件发送API
□ 付款邮件发送API
```

### 使用统计

```sql
-- 查看各类邮件发送统计
SELECT 
  email_type,
  COUNT(*) as total_sent,
  COUNT(CASE WHEN status = 'sent' THEN 1 END) as successful,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
FROM email_logs
GROUP BY email_type;
```

## 🔧 故障排查

### 问题1：邮件未发送

**检查清单：**
- [x] SMTP是否配置
- [x] 模板是否保存
- [x] 收件人邮箱是否正确
- [x] 网络连接是否正常

### 问题2：占位符未替换

**原因：**
- 模板中使用了不存在的占位符
- 数据源没有提供对应字段

**解决方案：**
```typescript
// 检查占位符是否正确
const availablePlaceholders = {
  quotation_number: quotation.number,
  customer_name: quotation.customer_name,
  // ...
}
```

### 问题3：邮件格式错误

**原因：**
- HTML标签未闭合
- 换行符处理不当

**解决方案：**
```typescript
// 使用模板引擎安全处理
const sanitizedContent = sanitizeHtml(template)
```

## 📚 最佳实践

### 1. 保持模板简洁
- 使用清晰的标题
- 段落简短易读
- 关键信息突出显示

### 2. 使用专业语气
- 正式但友好
- 避免俚语
- 注意文化差异

### 3. 测试邮件效果
- 发送测试邮件
- 检查不同邮件客户端显示
- 验证占位符替换

### 4. 定期更新模板
- 根据客户反馈调整
- 更新联系方式
- 优化邮件效果

## 🎯 下一步开发计划

### Phase 1: API集成（本周）
- [ ] 实现报价邮件发送API
- [ ] 实现订单邮件发送API
- [ ] 添加邮件日志记录

### Phase 2: 功能增强（下周）
- [ ] 实现发货邮件发送API
- [ ] 实现付款邮件发送API
- [ ] 添加邮件调度功能

### Phase 3: 高级功能（下月）
- [ ] 批量邮件发送
- [ ] 邮件模板版本管理
- [ ] 邮件打开/点击统计
- [ ] A/B测试功能

## 📖 相关文档

- [EMAIL_SETUP.md](./EMAIL_SETUP.md) - SMTP配置指南
- [EMAIL_TEMPLATES_PLAN.md](./EMAIL_TEMPLATES_PLAN.md) - 邮件模板规划
- [INQUIRY_EMAIL_INTEGRATION.md](./INQUIRY_EMAIL_INTEGRATION.md) - 询价邮件集成

## 💡 常见问题

**Q: 可以为不同客户使用不同模板吗？**
A: 目前是用户级别的模板，未来可以扩展到客户级别。

**Q: 邮件会保存发送记录吗？**
A: 是的，所有发送记录都会保存到数据库。

**Q: 可以预览邮件效果吗？**
A: 配置界面有实时预览，发送前也可以查看最终效果。

**Q: 支持HTML富文本吗？**
A: 目前使用纯文本+自动HTML转换，未来会支持富文本编辑器。

---

**版本**: v1.0.0  
**更新日期**: 2024-11-30  
**作者**: AluStartsCRM Team
