# CRM 邮件模板规划

## 📧 邮件场景分析

### 1. **报价邮件模板** ⭐ 核心（英文版）
向客户发送正式报价单
```
使用场景：报价单完成后发送给客户
必需字段：报价单号、客户名称、产品列表、总金额
模板字段：
- Email Subject (含{quotation_number}占位符)
- Greeting (问候语)
- Introduction (开场白)
- Payment Terms (付款条款)
- Validity Period (有效期)
- Closing Statement (结束语)
- Signature (签名)
- Footer Information (页脚)
```

### 2. **订单确认邮件** ⭐ 重要
订单创建后发送确认
```
使用场景：采购订单创建后通知供应商，或销售订单通知客户
必需字段：订单号、产品列表、交期、金额
模板字段：
- 主题模板
- 问候语
- 确认信息
- 注意事项
- 签名
```

### 3. **发货通知邮件** ⭐ 重要（英文版）
货物发出时通知
```
使用场景：订单发货时通知客户
必需字段：订单号、物流单号、预计到达时间
模板字段：
- Email Subject (主题模板)
- Greeting (问候语)
- Tracking Information (物流信息)
- Tracking URL (跟踪链接)
- Signature (签名)
```

### 4. **付款提醒邮件** 
提醒客户付款
```
使用场景：应收账款到期前/后提醒
必需字段：发票号、金额、到期日
模板字段：
- 主题模板
- 礼貌提醒语
- 付款信息
- 银行账户
- 联系方式
```

### 5. **客户关怀邮件**
定期联系维护客户关系
```
使用场景：节假日问候、定期关怀
模板字段：
- 问候语
- 关怀内容
- 新产品推荐
- 签名
```

### 6. **会议邀请邮件**
邀请客户/供应商参加会议
```
使用场景：商务会议、产品演示
必需字段：会议主题、时间、地点/链接
模板字段：
- 主题模板
- 邀请语
- 会议详情
- 确认回复请求
```

## 🎯 优先级推荐

### 第一批（立即实现）
- ✅ RFQ邮件模板（已完成）
- ✅ 询价邮件模板（已完成）
- 🔥 **报价邮件模板**（最重要，向客户发送报价）
- 🔥 **订单确认邮件**

### 第二批（后续添加）
- 发货通知邮件
- 付款提醒邮件
- 到货通知邮件

### 第三批（可选）
- 客户关怀邮件
- 节日问候邮件
- 会议邀请邮件

## 📋 数据库字段设计

```sql
-- 报价邮件模板（Quotation Email）
quotation_email_subject          text    -- 主题（含占位符）
quotation_email_greeting         text    -- 问候语
quotation_email_intro            text    -- 开场白
quotation_email_payment_terms    text    -- 付款条款
quotation_email_validity         text    -- 有效期说明
quotation_email_closing          text    -- 结束语
quotation_email_signature        text    -- 签名
quotation_email_footer           text    -- 页脚

-- 订单确认邮件模板（Order Confirmation Email）
order_email_subject              text    -- 主题
order_email_greeting             text    -- 问候语
order_email_confirmation         text    -- 确认信息
order_email_delivery_note        text    -- 交期说明
order_email_notes                text    -- 注意事项
order_email_signature            text    -- 签名

-- 发货通知邮件模板（Shipment Email）
shipment_email_subject           text    -- 主题
shipment_email_greeting          text    -- 问候语
shipment_email_tracking_info     text    -- 物流信息说明
shipment_email_signature         text    -- 签名

-- 付款提醒邮件模板（Payment Reminder Email）
payment_email_subject            text    -- 主题
payment_email_greeting           text    -- 问候语
payment_email_reminder           text    -- 提醒内容
payment_email_bank_info          text    -- 银行信息
payment_email_signature          text    -- 签名
```

## 🎨 模板设计原则

1. **灵活性**：使用占位符支持动态内容
2. **专业性**：提供专业的默认模板
3. **本地化**：支持中英文双语
4. **个性化**：每个公司可以自定义
5. **一致性**：所有模板风格统一

## 📝 占位符规范

```
通用占位符：
{company_name}      - 公司名称
{customer_name}     - 客户名称
{contact_name}      - 联系人姓名
{date}              - 日期
{current_date}      - 当前日期

业务占位符：
{quotation_number}  - 报价单号
{order_number}      - 订单号
{invoice_number}    - 发票号
{amount}            - 金额
{currency}          - 币种
{tracking_number}   - 物流单号
{delivery_date}     - 交货日期
```

## 🚀 实现计划

### Phase 1: 报价和订单邮件（本次实现）
```
1. 添加报价邮件模板字段
2. 添加订单确认邮件模板字段
3. 创建配置界面（新增2个标签页）
4. 实现发送API
5. 编写文档
```

### Phase 2: 物流和付款邮件
```
1. 添加发货通知模板
2. 添加付款提醒模板
3. 集成到相关业务流程
```

### Phase 3: 客户关怀邮件
```
1. 添加客户关怀模板
2. 实现批量发送功能
3. 添加邮件调度功能
```
