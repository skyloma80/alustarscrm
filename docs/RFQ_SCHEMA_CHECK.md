# RFQ 模块架构检查报告

> 生成时间：2025-11-28

## 📊 数据库表结构

### 1. **rfqs** (RFQ 主表)
```sql
id                      text
rfq_number              text (NOT NULL, UNIQUE)
title                   text (NOT NULL)
description             text
project_id              text
customer_id             text
currency                text (DEFAULT 'USD')
incoterm                text
payment_terms           text
expected_delivery_date  date
status                  text (DEFAULT 'draft') -- draft, sent, quoted, closed
ai_analysis             jsonb
ai_analyzed_at          timestamptz
agent_config            jsonb
created_by              uuid
created_at              timestamptz (DEFAULT now())
updated_at              timestamptz (DEFAULT now())
attachments             text[] (DEFAULT '{}')
issue_date              date
response_deadline       date
required_by_date        date
special_instructions    text
port_of_loading         text
port_of_destination     text
sent_at                 timestamptz
```

### 2. **rfq_items** (产品明细表) ⭐ 唯一数据源
```sql
id                text
rfq_id            text (NOT NULL, FK -> rfqs.id)
product_id        text (FK -> products.id)
product_name      text (NOT NULL)
product_name_cn   text
description       text
sku               text
part_number       text
quantity          integer (NOT NULL)
unit              text (DEFAULT 'PCS')
target_price      numeric(15,2)
currency          text (DEFAULT 'USD')
required_specs    jsonb
sort_order        integer (DEFAULT 0)
remarks           text
created_at        timestamptz (DEFAULT now())
```

### 3. **rfq_suppliers** (供应商关联表)
```sql
id                text
rfq_id            text (NOT NULL, FK -> rfqs.id)
supplier_id       text (NOT NULL, FK -> suppliers.id)
sent_at           timestamptz
sent_to_email     text
send_status       text (DEFAULT 'pending')
replied_at        timestamptz
created_at        timestamptz (DEFAULT now())
```

### 4. **rfq_quotations** (报价主表)
```sql
id                      text
supplier_id             text (NOT NULL, FK -> suppliers.id)
quotation_number        text
rfq_id                  text (NOT NULL, FK -> rfqs.id)
quotation_date          date
total_amount            numeric(15,2)
currency                text (DEFAULT 'USD')
lead_time               integer
payment_terms           text
delivery_terms          text
validity_days           integer
notes                   text
status                  text (DEFAULT 'draft')
ai_extracted            boolean (DEFAULT false)
extraction_metadata     jsonb
submitted_at            timestamptz
created_at              timestamptz (DEFAULT now())
updated_at              timestamptz (DEFAULT now())
```

### 5. **rfq_quotation_items** (报价明细表)
```sql
id                text
quotation_id      text (NOT NULL, FK -> rfq_quotations.id)
product_id        text (FK -> products.id)
rfq_item_id       text (FK -> rfq_items.id)
product_name      text (NOT NULL)
sku               text
part_number       text
quantity          integer (NOT NULL)
unit              text (DEFAULT 'PCS')
unit_price        numeric(15,2)
total_price       numeric(15,2)
currency          text (DEFAULT 'USD')
remarks           text
```

### 6. **rfq_product_selections** (产品选择表 - AI比价后)
```sql
id                    text
rfq_id                text (NOT NULL, FK -> rfqs.id)
product_id            text (FK -> products.id)
rfq_item_id           text (FK -> rfq_items.id)
selected_supplier_id  text (FK -> suppliers.id)
selected_quotation_id text (FK -> rfq_quotations.id)
unit_price            numeric(15,2)
total_price           numeric(15,2)
currency              text (DEFAULT 'USD')
reason                text
created_at            timestamptz (DEFAULT now())
```

---

## 🔗 表关系图

```
rfqs (1)
  ├─→ rfq_items (N) ⭐ 产品明细
  ├─→ rfq_suppliers (N) → suppliers (1)
  ├─→ rfq_quotations (N) → suppliers (1)
  │     └─→ rfq_quotation_items (N)
  └─→ rfq_product_selections (N) → suppliers (1)
```

---

## ⚠️ 需要检查的 API 字段匹配问题

### 1. POST /api/rfqs (创建 RFQ)

**检查项**：
- ✅ `rfq_number` - 自动生成
- ✅ `title`, `description`, `project_id`, `customer_id` - 基本字段
- ✅ `currency`, `incoterm`, `payment_terms` - 贸易条款
- ✅ `issue_date`, `response_deadline`, `required_by_date` - 日期字段
- ✅ `special_instructions`, `port_of_loading`, `port_of_destination` - 附加信息
- ✅ `attachments` - 文件数组
- ✅ `status` - 状态字段
- ✅ `sent_at` - 发送时间 (状态为sent时设置)
- ❌ **items JSONB字段** - 已移除，使用 rfq_items 表

**必须保存到 rfq_items 表的字段**：
```typescript
{
  rfq_id: string
  product_name: string        // 必需
  product_name_cn?: string
  description?: string
  sku?: string
  part_number?: string
  quantity: number            // 必需
  unit?: string               // 默认 'PCS'
  target_price?: number
  currency?: string           // 默认 'USD'
  required_specs?: any        // JSONB
  sort_order: number
  remarks?: string
}
```

### 2. GET /api/rfqs/[id] (获取 RFQ 详情)

**必须包含的关联查询**：
- ✅ `rfq_items` - 产品明细
- ✅ `rfq_suppliers` - 供应商列表
- ✅ `rfq_quotations` - 报价列表
  - ✅ `rfq_quotation_items` - 报价明细
- ⚠️ `rfq_product_selections` - AI 选择结果

### 3. POST /api/rfqs/[id]/analyze-quotations (AI 比价)

**输入数据来源**：
- ✅ `rfq_items` - 产品清单
- ✅ `rfq_quotations` + `rfq_quotation_items` - 各供应商报价

**输出保存**：
- ✅ `rfqs.ai_analysis` (JSONB) - AI 分析结果
- ✅ `rfqs.ai_analyzed_at` - 分析时间

### 4. POST /api/rfqs/[id]/generate-purchase-orders

**输入来源**：
- ✅ `rfqs.ai_analysis` - AI 推荐方案
- ✅ `rfq_items` - 产品清单
- ✅ `rfq_quotations` - 选中的报价

**应保存到 rfq_product_selections**：
```typescript
{
  rfq_id: string
  rfq_item_id: string
  selected_supplier_id: string
  selected_quotation_id: string
  unit_price: number
  total_price: number
  currency: string
  reason: string  // AI推荐理由
}
```

---

## 🐛 已知问题和修复

### ✅ 已修复
1. **移除 `rfqs.items` JSONB 字段引用**
   - 文件：`/app/api/rfqs/route.ts`
   - 修复：创建时不再保存到 items 字段，严格使用 rfq_items 表

2. **邮件发送时从 rfq_items 查询**
   - 文件：`/app/api/rfqs/route.ts`
   - 修复：添加查询 rfq_items 的代码

3. **前端显示简化**
   - 文件：`/app/rfqs/[id]/page.tsx`
   - 修复：移除对 items JSONB 的回退逻辑

4. **添加 sent_at 字段**
   - 文件：`01_complete_schema.sql`
   - 修复：在 rfqs 表添加 sent_at 字段

### ⚠️ 待验证
1. **rfq_product_selections 表使用**
   - 生成采购订单时应该保存产品选择记录
   - 用于记录每个产品选择了哪个供应商

2. **报价导入 API**
   - 检查是否正确保存到 rfq_quotation_items 表

---

## 📝 API 字段映射对照表

| API 字段 | 数据库表 | 数据库字段 | 备注 |
|---------|---------|-----------|------|
| `items[]` | `rfq_items` | 所有字段 | 创建时插入 |
| `rfq.items` | ❌ 不存在 | - | 已移除 JSONB 方案 |
| `status='sent'` | `rfqs` | `sent_at` | 自动记录时间 |
| `ai_analysis` | `rfqs` | `ai_analysis` | JSONB 存储 |
| 产品明细 | `rfq_items` | - | 唯一数据源 |
| 报价明细 | `rfq_quotation_items` | - | 关联 rfq_quotations |

---

## ✅ 建议的验证步骤

1. **创建 RFQ**
   - 检查 rfqs 表记录
   - 检查 rfq_items 表记录（产品明细）
   - 检查 rfq_suppliers 表记录

2. **发送 RFQ**
   - 检查 sent_at 字段是否记录
   - 检查 status 是否变为 'sent'
   - 检查邮件是否包含产品明细

3. **提交报价**
   - 检查 rfq_quotations 表
   - 检查 rfq_quotation_items 表

4. **AI 比价**
   - 检查 ai_analysis 字段
   - 检查 ai_analyzed_at 字段

5. **生成采购订单**
   - 检查 rfq_product_selections 表（应该记录选择）
   - 检查 purchase_orders 表

---

## 🎯 总结

### 数据库架构 ✅
- 6 张表结构完整
- 关系清晰
- 支持完整的 RFQ 业务流程

### API 匹配度 ⚠️
- 主要 API 已匹配
- 已移除 JSONB items 字段引用
- 建议完善 rfq_product_selections 的使用

### 下一步行动
1. 测试完整的 RFQ 流程
2. 验证所有 API 的数据保存
3. 补充 rfq_product_selections 的保存逻辑
