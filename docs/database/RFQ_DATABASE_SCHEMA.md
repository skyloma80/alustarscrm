# RFQ 模块数据库架构文档

> **用途：** API 和前端开发指南  
> **更新时间：** 2025-11-28  
> **数据源：** `supabase/migrations/01_complete_schema.sql`

---

## 📋 目录

1. [架构概览](#架构概览)
2. [核心表结构](#核心表结构)
3. [数据关系图](#数据关系图)
4. [API 开发指南](#api-开发指南)
5. [前端开发指南](#前端开发指南)
6. [查询示例](#查询示例)

---

## 架构概览

### 🎯 核心设计原则

✅ **单一数据源** - `rfq_items` 表是产品数据的唯一来源  
✅ **无冗余 JSONB** - `rfqs` 表不再包含 `items` JSONB 字段  
✅ **关系型设计** - 所有数据通过外键关联  
✅ **支持混合采购** - 可以从不同供应商选择不同产品

### 📊 表清单（6张核心表）

| 表名 | 用途 | 行数估计 |
|------|------|---------|
| `rfqs` | RFQ 主表 | 主数据 |
| `rfq_items` | 产品明细（⭐唯一数据源） | 1:N |
| `rfq_suppliers` | 供应商发送记录 | 1:N |
| `rfq_quotations` | 供应商报价 | 1:N |
| `rfq_quotation_items` | 报价明细 | 1:N:N |
| `rfq_product_selections` | 产品选择记录 | 1:N |

---

## 核心表结构

### 1. `rfqs` - RFQ 主表 ⭐

**用途：** 询价单主表，存储 RFQ 的基本信息和商务条件

```sql
CREATE TABLE "public"."rfqs" (
    -- 主键和基本信息
    "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "rfq_number" text NOT NULL,              -- RFQ编号（唯一）
    "title" text NOT NULL,                    -- RFQ标题
    "description" text,                       -- 描述
    
    -- 关联信息
    "project_id" text,                        -- 关联项目
    "customer_id" text,                       -- 关联客户
    
    -- 商务条件
    "currency" text DEFAULT 'USD',            -- 货币
    "incoterm" text,                          -- 贸易术语
    "payment_terms" text,                     -- 付款条件
    "expected_delivery_date" date,            -- 期望交期
    
    -- 状态和时间
    "status" text DEFAULT 'draft',            -- 状态：draft, sent, quoted, closed
    "issue_date" date,                        -- 发布日期
    "response_deadline" date,                 -- 响应截止日期
    "required_by_date" date,                  -- 客户要求交期
    
    -- 物流信息
    "port_of_loading" text,                   -- 装货港
    "port_of_destination" text,               -- 目的港
    
    -- 附加信息
    "special_instructions" text,              -- 特殊说明
    "attachments" text[] DEFAULT '{}',        -- 附件数组
    
    -- AI 分析
    "ai_analysis" jsonb,                      -- AI比价分析结果
    "ai_analyzed_at" timestamptz,             -- AI分析时间
    
    -- 审计字段
    "created_by" uuid,                        -- 创建人
    "created_at" timestamptz DEFAULT now(),
    "updated_at" timestamptz DEFAULT now(),
    
    -- 约束
    CONSTRAINT "rfqs_status_check" 
        CHECK (status IN ('draft', 'sent', 'quoted', 'closed'))
);
```

**重要说明：**
- ⚠️ **不包含 `items` JSONB 字段** - 产品数据在 `rfq_items` 表中
- ✅ `rfq_number` 应设置唯一索引
- ✅ `status` 字段有明确的状态流转

**外键关系：**
```sql
-- 关联项目（级联删除）
FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE

-- 关联客户（设置为NULL）
FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL

-- 创建人
FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id")
```

---

### 2. `rfq_items` - RFQ 产品明细表 ⭐⭐⭐

**用途：** **唯一的产品数据源**，包含完整的 SKU、Part Number 等信息

```sql
CREATE TABLE "public"."rfq_items" (
    -- 主键
    "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联
    "rfq_id" text NOT NULL,                   -- 关联 RFQ
    "product_id" text,                        -- 关联产品（可选）
    
    -- 产品基本信息
    "product_name" text NOT NULL,             -- 产品名称（必填）
    "product_name_cn" text,                   -- 中文名称
    "description" text,                       -- 产品描述
    
    -- SKU 信息（核心字段）
    "sku" text,                               -- SKU 编码
    "part_number" text,                       -- 零件号
    
    -- 数量和单位
    "quantity" integer NOT NULL,              -- 询价数量（必填）
    "unit" text DEFAULT 'PCS',                -- 单位
    
    -- 价格信息
    "target_price" numeric(15,2),             -- 目标价格
    "currency" text DEFAULT 'USD',            -- 货币
    
    -- 规格要求
    "required_specs" jsonb,                   -- 必需规格（JSONB）
    
    -- 其他
    "sort_order" integer DEFAULT 0,           -- 排序
    "remarks" text,                           -- 备注
    "created_at" timestamptz DEFAULT now()
);
```

**关键特性：**
- ⭐ **唯一数据源** - 所有产品信息都在这里
- ✅ 支持 SKU 和 Part Number
- ✅ 可选关联到 `products` 表
- ✅ 支持 JSONB 存储复杂规格

**外键关系：**
```sql
-- 关联 RFQ（级联删除）
FOREIGN KEY ("rfq_id") REFERENCES "rfqs"("id") ON DELETE CASCADE

-- 关联产品（可选，设置为NULL）
FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL
```

**推荐索引：**
```sql
CREATE INDEX idx_rfq_items_rfq_id ON rfq_items(rfq_id);
CREATE INDEX idx_rfq_items_product_id ON rfq_items(product_id);
CREATE INDEX idx_rfq_items_sku ON rfq_items(sku);
CREATE INDEX idx_rfq_items_part_number ON rfq_items(part_number);
```

---

### 3. `rfq_suppliers` - 供应商发送记录表

**用途：** 记录 RFQ 发送给哪些供应商，以及响应状态

```sql
CREATE TABLE "public"."rfq_suppliers" (
    -- 主键
    "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联
    "rfq_id" text NOT NULL,                   -- 关联 RFQ
    "supplier_id" text NOT NULL,              -- 关联供应商
    
    -- 发送信息
    "sent_at" timestamptz,                    -- 发送时间
    "sent_to_email" text,                     -- 发送邮箱
    "send_status" text DEFAULT 'pending',     -- 发送状态
    
    -- 响应信息
    "replied_at" timestamptz,                 -- 回复时间
    "reply_status" text DEFAULT 'pending',    -- 回复状态
    
    -- 其他
    "notes" text,                             -- 备注
    "created_at" timestamptz DEFAULT now(),
    "updated_at" timestamptz DEFAULT now(),
    
    -- 约束
    CONSTRAINT "rfq_suppliers_send_status_check"
        CHECK (send_status IN ('pending', 'sent', 'failed', 'bounced')),
    CONSTRAINT "rfq_suppliers_reply_status_check"
        CHECK (reply_status IN ('pending', 'replied', 'declined', 'expired'))
);
```

**状态说明：**

**发送状态 (`send_status`)：**
- `pending` - 待发送
- `sent` - 已发送
- `failed` - 发送失败
- `bounced` - 邮件退回

**回复状态 (`reply_status`)：**
- `pending` - 等待回复
- `replied` - 已回复
- `declined` - 拒绝报价
- `expired` - 已过期

**外键关系：**
```sql
FOREIGN KEY ("rfq_id") REFERENCES "rfqs"("id") ON DELETE CASCADE
FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE RESTRICT
```

---

### 4. `rfq_quotations` - 供应商报价主表

**用途：** 存储供应商的报价信息和评分

```sql
CREATE TABLE "public"."rfq_quotations" (
    -- 主键
    "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联
    "rfq_id" text NOT NULL,                   -- 关联 RFQ
    "supplier_id" text NOT NULL,              -- 关联供应商
    
    -- 报价基本信息
    "quotation_number" text,                  -- 报价单号
    "quoted_by" text,                         -- 报价人
    "quoted_at" timestamptz DEFAULT now(),    -- 报价时间
    
    -- 商务条件
    "currency" text DEFAULT 'USD',            -- 货币
    "incoterm" text,                          -- 贸易术语
    "payment_terms" text,                     -- 付款条件
    "delivery_terms" text,                    -- 交货条件
    "lead_time_days" integer,                 -- 交货期（天）
    
    -- 有效期
    "valid_from" date DEFAULT CURRENT_DATE,   -- 有效起始日期
    "valid_until" date,                       -- 有效截止日期
    
    -- 金额
    "total_amount" numeric(15,2),             -- 总金额
    
    -- 状态
    "status" text DEFAULT 'received',         -- 状态
    
    -- 评分（0-10）
    "quality_score" numeric(3,2),             -- 质量评分
    "price_score" numeric(3,2),               -- 价格评分
    "delivery_score" numeric(3,2),            -- 交期评分
    "overall_score" numeric(3,2),             -- 综合评分
    
    -- AI 分析
    "ai_analysis" jsonb,                      -- AI 分析结果
    
    -- 其他
    "notes" text,
    "created_at" timestamptz DEFAULT now(),
    "updated_at" timestamptz DEFAULT now(),
    
    -- 约束
    CONSTRAINT "rfq_quotations_status_check"
        CHECK (status IN ('received', 'under_review', 'selected', 
                         'accepted', 'rejected', 'expired'))
);
```

**状态流转：**
```
received → under_review → selected → accepted
                       ↓
                    rejected
```

**外键关系：**
```sql
FOREIGN KEY ("rfq_id") REFERENCES "rfqs"("id") ON DELETE CASCADE
FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE RESTRICT
```

---

### 5. `rfq_quotation_items` - 报价明细表

**用途：** 存储供应商对每个产品的具体报价

```sql
CREATE TABLE "public"."rfq_quotation_items" (
    -- 主键
    "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联
    "quotation_id" text NOT NULL,             -- 关联报价单
    "product_id" text,                        -- 关联产品（可选）
    
    -- 产品信息
    "product_name" text NOT NULL,             -- 产品名称
    "product_description" text,               -- 产品描述
    "specifications" text,                    -- 规格说明
    
    -- 数量和单位
    "quantity" integer NOT NULL,              -- 数量
    "unit" text DEFAULT 'pcs',                -- 单位
    
    -- 价格（核心）
    "unit_price" numeric(15,2) NOT NULL,      -- 单价
    "total_price" numeric(15,2) NOT NULL,     -- 总价
    
    -- 采购条件
    "moq" integer,                            -- 最小起订量
    "lead_time_days" integer,                 -- 交货期
    "origin_country" text,                    -- 原产地
    
    -- 选择状态
    "is_selected" boolean DEFAULT false,      -- 是否被选中
    "selection_reason" text,                  -- 选择原因
    
    -- 其他
    "notes" text,
    "created_at" timestamptz DEFAULT now()
);
```

**关键字段：**
- `unit_price` - 供应商报的单价
- `total_price` - 单价 × 数量
- `is_selected` - 标记是否选中此报价

**外键关系：**
```sql
FOREIGN KEY ("quotation_id") REFERENCES "rfq_quotations"("id") ON DELETE CASCADE
FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL
```

---

### 6. `rfq_product_selections` - 产品选择记录表

**用途：** 记录比价后为每个产品选择的供应商（支持混合采购）

```sql
CREATE TABLE "public"."rfq_product_selections" (
    -- 主键
    "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联
    "rfq_id" text NOT NULL,                   -- 关联 RFQ
    "product_id" text,                        -- 产品ID（旧系统）
    "rfq_item_id" text,                       -- RFQ产品项ID（新系统）⭐
    
    -- 选择的报价
    "selected_quotation_id" text NOT NULL,    -- 选中的报价单
    "selected_quotation_item_id" text NOT NULL, -- 选中的报价明细
    "selected_supplier_id" text NOT NULL,     -- 选中的供应商
    
    -- 价格信息
    "unit_price" numeric(15,2) NOT NULL,      -- 选中的单价
    "currency" text DEFAULT 'USD',
    
    -- 选择原因
    "selection_reason" text,                  -- 选择理由
    "selection_notes" text,                   -- 选择备注
    
    -- 审计
    "selected_by" uuid NOT NULL,              -- 选择人
    "selected_at" timestamptz DEFAULT now()   -- 选择时间
);
```

**核心功能：**
- ⭐ 支持**混合采购** - 不同产品可以选择不同供应商
- ✅ 记录选择的具体报价明细
- ✅ 记录选择原因和操作人

**外键关系：**
```sql
FOREIGN KEY ("rfq_id") REFERENCES "rfqs"("id") ON DELETE CASCADE
FOREIGN KEY ("rfq_item_id") REFERENCES "rfq_items"("id") ON DELETE CASCADE
FOREIGN KEY ("selected_quotation_id") REFERENCES "rfq_quotations"("id") ON DELETE CASCADE
FOREIGN KEY ("selected_quotation_item_id") REFERENCES "rfq_quotation_items"("id") ON DELETE CASCADE
FOREIGN KEY ("selected_supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE
FOREIGN KEY ("selected_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT
```

---

## 数据关系图

### ER 图

```
┌─────────────────┐
│     rfqs        │ RFQ主表
│  (id, number)   │
└────────┬────────┘
         │ 1
         │
         ├─────────────────────────────────────┐
         │                                     │
         │ N                                   │ N
┌────────▼─────────┐                  ┌────────▼─────────┐
│   rfq_items      │ ⭐产品明细       │  rfq_suppliers   │ 供应商记录
│ (sku, quantity)  │                  │  (send_status)   │
└────────┬─────────┘                  └────────┬─────────┘
         │                                     │
         │                                     │ 1
         │                                     │
         │                            ┌────────▼──────────┐
         │                            │ rfq_quotations    │ 供应商报价
         │                            │ (total_amount)    │
         │                            └────────┬──────────┘
         │                                     │ 1
         │                                     │
         │                                     │ N
         │                            ┌────────▼─────────────┐
         │                            │ rfq_quotation_items  │ 报价明细
         │                            │ (unit_price)         │
         │                            └────────┬─────────────┘
         │                                     │
         │ 1                                   │
         │                                     │
         └─────────────────┬───────────────────┘
                           │
                           │ N
                  ┌────────▼──────────────┐
                  │ rfq_product_selections│ 产品选择
                  │ (selected_supplier)   │
                  └───────────────────────┘
```

### 数据流程

```
1. 创建 RFQ
   └─> 添加产品到 rfq_items ⭐

2. 发送给供应商
   └─> 记录到 rfq_suppliers

3. 供应商报价
   ├─> 创建 rfq_quotations
   └─> 添加明细到 rfq_quotation_items

4. 比价选择
   └─> 记录选择到 rfq_product_selections

5. 生成采购订单
   └─> 根据 rfq_product_selections 创建 PO
```

---

## API 开发指南

### 🔥 核心 API 端点

#### 1. 创建 RFQ

**POST `/api/rfqs`**

```typescript
interface CreateRFQRequest {
  title: string;
  description?: string;
  project_id?: string;
  customer_id?: string;
  currency?: string;
  incoterm?: string;
  payment_terms?: string;
  expected_delivery_date?: string;
  issue_date?: string;
  response_deadline?: string;
  required_by_date?: string;
  port_of_loading?: string;
  port_of_destination?: string;
  special_instructions?: string;
  attachments?: string[];
  
  // ⭐ 产品列表
  items: Array<{
    product_id?: string;
    product_name: string;
    product_name_cn?: string;
    description?: string;
    sku?: string;
    part_number?: string;
    quantity: number;
    unit?: string;
    target_price?: number;
    currency?: string;
    required_specs?: object;
    remarks?: string;
    sort_order?: number;
  }>;
}

// 实现示例
async function createRFQ(data: CreateRFQRequest) {
  const supabase = createClient();
  
  // 1. 创建 RFQ 主记录
  const { data: rfq, error: rfqError } = await supabase
    .from('rfqs')
    .insert({
      rfq_number: generateRFQNumber(), // 自动生成编号
      title: data.title,
      description: data.description,
      project_id: data.project_id,
      customer_id: data.customer_id,
      currency: data.currency || 'USD',
      // ... 其他字段
      status: 'draft',
      created_by: user.id
    })
    .select()
    .single();
  
  if (rfqError) throw rfqError;
  
  // 2. 批量插入产品明细
  const { error: itemsError } = await supabase
    .from('rfq_items')
    .insert(
      data.items.map((item, index) => ({
        rfq_id: rfq.id,
        ...item,
        sort_order: item.sort_order ?? index
      }))
    );
  
  if (itemsError) throw itemsError;
  
  return rfq;
}
```

---

#### 2. 获取 RFQ 详情

**GET `/api/rfqs/[id]`**

```typescript
async function getRFQDetail(id: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('rfqs')
    .select(`
      *,
      project:projects(id, name, project_number),
      customer:customers(id, name, email),
      created_by_user:auth.users(id, email),
      
      // ⭐ 关联产品明细（唯一数据源）
      items:rfq_items(
        *,
        product:products(id, name, sku)
      ),
      
      // 供应商记录
      suppliers:rfq_suppliers(
        *,
        supplier:suppliers(id, name, email)
      ),
      
      // 报价记录
      quotations:rfq_quotations(
        *,
        supplier:suppliers(id, name),
        items:rfq_quotation_items(*)
      ),
      
      // 选择记录
      selections:rfq_product_selections(
        *,
        rfq_item:rfq_items(*),
        supplier:suppliers(id, name)
      )
    `)
    .eq('id', id)
    .single();
  
  return data;
}
```

**返回结构：**
```typescript
interface RFQDetail {
  id: string;
  rfq_number: string;
  title: string;
  status: 'draft' | 'sent' | 'quoted' | 'closed';
  
  // 关联数据
  project?: Project;
  customer?: Customer;
  
  // ⭐ 产品明细（唯一数据源）
  items: RFQItem[];
  
  // 供应商和报价
  suppliers: RFQSupplier[];
  quotations: RFQQuotation[];
  
  // 选择记录
  selections: RFQProductSelection[];
}
```

---

#### 3. 发送 RFQ 给供应商

**POST `/api/rfqs/[id]/send`**

```typescript
interface SendRFQRequest {
  supplier_ids: string[];  // 供应商ID列表
  email_template?: string; // 邮件模板
}

async function sendRFQToSuppliers(rfqId: string, data: SendRFQRequest) {
  const supabase = createClient();
  
  // 1. 更新 RFQ 状态
  await supabase
    .from('rfqs')
    .update({ status: 'sent' })
    .eq('id', rfqId);
  
  // 2. 创建供应商发送记录
  const supplierRecords = data.supplier_ids.map(supplierId => ({
    rfq_id: rfqId,
    supplier_id: supplierId,
    send_status: 'pending',
    reply_status: 'pending'
  }));
  
  await supabase
    .from('rfq_suppliers')
    .insert(supplierRecords);
  
  // 3. 发送邮件（异步）
  for (const supplierId of data.supplier_ids) {
    await sendRFQEmail(rfqId, supplierId);
  }
  
  return { success: true };
}
```

---

#### 4. 提交供应商报价

**POST `/api/rfqs/[id]/quotations`**

```typescript
interface SubmitQuotationRequest {
  supplier_id: string;
  quotation_number?: string;
  quoted_by?: string;
  currency?: string;
  incoterm?: string;
  payment_terms?: string;
  delivery_terms?: string;
  lead_time_days?: number;
  valid_until?: string;
  notes?: string;
  
  // ⭐ 报价明细
  items: Array<{
    product_id?: string;
    product_name: string;
    product_description?: string;
    specifications?: string;
    quantity: number;
    unit?: string;
    unit_price: number;      // 单价
    moq?: number;
    lead_time_days?: number;
    origin_country?: string;
    notes?: string;
  }>;
}

async function submitQuotation(rfqId: string, data: SubmitQuotationRequest) {
  const supabase = createClient();
  
  // 1. 创建报价主记录
  const { data: quotation, error: quotationError } = await supabase
    .from('rfq_quotations')
    .insert({
      rfq_id: rfqId,
      supplier_id: data.supplier_id,
      quotation_number: data.quotation_number,
      quoted_by: data.quoted_by,
      currency: data.currency || 'USD',
      incoterm: data.incoterm,
      payment_terms: data.payment_terms,
      delivery_terms: data.delivery_terms,
      lead_time_days: data.lead_time_days,
      valid_until: data.valid_until,
      total_amount: calculateTotalAmount(data.items),
      status: 'received',
      notes: data.notes
    })
    .select()
    .single();
  
  if (quotationError) throw quotationError;
  
  // 2. 插入报价明细
  const { error: itemsError } = await supabase
    .from('rfq_quotation_items')
    .insert(
      data.items.map(item => ({
        quotation_id: quotation.id,
        product_id: item.product_id,
        product_name: item.product_name,
        product_description: item.product_description,
        specifications: item.specifications,
        quantity: item.quantity,
        unit: item.unit || 'pcs',
        unit_price: item.unit_price,
        total_price: item.unit_price * item.quantity,
        moq: item.moq,
        lead_time_days: item.lead_time_days,
        origin_country: item.origin_country,
        notes: item.notes
      }))
    );
  
  if (itemsError) throw itemsError;
  
  // 3. 更新供应商回复状态
  await supabase
    .from('rfq_suppliers')
    .update({
      reply_status: 'replied',
      replied_at: new Date().toISOString()
    })
    .match({ rfq_id: rfqId, supplier_id: data.supplier_id });
  
  return quotation;
}
```

---

#### 5. AI 比价分析

**POST `/api/rfqs/[id]/analyze-quotations`**

```typescript
async function analyzeQuotations(rfqId: string) {
  const supabase = createClient();
  
  // 1. 获取所有报价
  const { data: quotations } = await supabase
    .from('rfq_quotations')
    .select(`
      *,
      supplier:suppliers(*),
      items:rfq_quotation_items(*)
    `)
    .eq('rfq_id', rfqId)
    .eq('status', 'received');
  
  // 2. 调用 AI 分析
  const analysis = await callAIAnalysis({
    rfq_id: rfqId,
    quotations: quotations
  });
  
  // 3. 更新每个报价的评分
  for (const quotation of quotations) {
    const scores = analysis.scores[quotation.id];
    
    await supabase
      .from('rfq_quotations')
      .update({
        quality_score: scores.quality,
        price_score: scores.price,
        delivery_score: scores.delivery,
        overall_score: scores.overall,
        ai_analysis: scores.details
      })
      .eq('id', quotation.id);
  }
  
  // 4. 更新 RFQ 的 AI 分析结果
  await supabase
    .from('rfqs')
    .update({
      ai_analysis: analysis.recommendations,
      ai_analyzed_at: new Date().toISOString()
    })
    .eq('id', rfqId);
  
  return analysis;
}
```

---

#### 6. 选择供应商（混合采购）

**POST `/api/rfqs/[id]/select-products`**

```typescript
interface SelectProductsRequest {
  selections: Array<{
    rfq_item_id: string;          // RFQ产品项ID
    quotation_id: string;          // 选中的报价单
    quotation_item_id: string;     // 选中的报价明细
    supplier_id: string;           // 供应商ID
    unit_price: number;            // 单价
    currency?: string;
    selection_reason?: string;     // 选择理由
    selection_notes?: string;
  }>;
}

async function selectProducts(rfqId: string, data: SelectProductsRequest) {
  const supabase = createClient();
  const userId = getCurrentUserId();
  
  // 批量插入选择记录
  const { error } = await supabase
    .from('rfq_product_selections')
    .insert(
      data.selections.map(selection => ({
        rfq_id: rfqId,
        rfq_item_id: selection.rfq_item_id,
        selected_quotation_id: selection.quotation_id,
        selected_quotation_item_id: selection.quotation_item_id,
        selected_supplier_id: selection.supplier_id,
        unit_price: selection.unit_price,
        currency: selection.currency || 'USD',
        selection_reason: selection.selection_reason,
        selection_notes: selection.selection_notes,
        selected_by: userId,
        selected_at: new Date().toISOString()
      }))
    );
  
  if (error) throw error;
  
  // 更新报价明细的选中状态
  for (const selection of data.selections) {
    await supabase
      .from('rfq_quotation_items')
      .update({ is_selected: true })
      .eq('id', selection.quotation_item_id);
  }
  
  return { success: true };
}
```

---

### 📊 查询优化建议

#### 1. 使用索引

```sql
-- RFQ 主表
CREATE INDEX idx_rfqs_project_id ON rfqs(project_id);
CREATE INDEX idx_rfqs_customer_id ON rfqs(customer_id);
CREATE INDEX idx_rfqs_status ON rfqs(status);
CREATE INDEX idx_rfqs_created_by ON rfqs(created_by);

-- RFQ 产品明细
CREATE INDEX idx_rfq_items_rfq_id ON rfq_items(rfq_id);
CREATE INDEX idx_rfq_items_product_id ON rfq_items(product_id);
CREATE INDEX idx_rfq_items_sku ON rfq_items(sku);

-- 供应商记录
CREATE INDEX idx_rfq_suppliers_rfq_id ON rfq_suppliers(rfq_id);
CREATE INDEX idx_rfq_suppliers_supplier_id ON rfq_suppliers(supplier_id);

-- 报价
CREATE INDEX idx_rfq_quotations_rfq_id ON rfq_quotations(rfq_id);
CREATE INDEX idx_rfq_quotations_supplier_id ON rfq_quotations(supplier_id);
```

#### 2. 分页查询

```typescript
async function listRFQs(params: {
  page: number;
  pageSize: number;
  status?: string;
  project_id?: string;
}) {
  const supabase = createClient();
  const offset = (params.page - 1) * params.pageSize;
  
  let query = supabase
    .from('rfqs')
    .select(`
      *,
      project:projects(id, name),
      items:rfq_items(count)
    `, { count: 'exact' });
  
  if (params.status) {
    query = query.eq('status', params.status);
  }
  
  if (params.project_id) {
    query = query.eq('project_id', params.project_id);
  }
  
  const { data, count, error } = await query
    .range(offset, offset + params.pageSize - 1)
    .order('created_at', { ascending: false });
  
  return {
    data,
    total: count,
    page: params.page,
    pageSize: params.pageSize
  };
}
```

---

## 前端开发指南

### 🎨 TypeScript 类型定义

```typescript
// ==================== 核心类型 ====================

// RFQ 主表
export interface RFQ {
  id: string;
  rfq_number: string;
  title: string;
  description?: string;
  project_id?: string;
  customer_id?: string;
  currency: string;
  incoterm?: string;
  payment_terms?: string;
  expected_delivery_date?: string;
  status: 'draft' | 'sent' | 'quoted' | 'closed';
  issue_date?: string;
  response_deadline?: string;
  required_by_date?: string;
  port_of_loading?: string;
  port_of_destination?: string;
  special_instructions?: string;
  attachments?: string[];
  ai_analysis?: AIAnalysis;
  ai_analyzed_at?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// RFQ 产品明细（⭐唯一数据源）
export interface RFQItem {
  id: string;
  rfq_id: string;
  product_id?: string;
  product_name: string;
  product_name_cn?: string;
  description?: string;
  sku?: string;
  part_number?: string;
  quantity: number;
  unit: string;
  target_price?: number;
  currency: string;
  required_specs?: Record<string, any>;
  sort_order: number;
  remarks?: string;
  created_at: string;
}

// 供应商发送记录
export interface RFQSupplier {
  id: string;
  rfq_id: string;
  supplier_id: string;
  sent_at?: string;
  sent_to_email?: string;
  send_status: 'pending' | 'sent' | 'failed' | 'bounced';
  replied_at?: string;
  reply_status: 'pending' | 'replied' | 'declined' | 'expired';
  notes?: string;
  created_at: string;
  updated_at: string;
}

// 供应商报价
export interface RFQQuotation {
  id: string;
  rfq_id: string;
  supplier_id: string;
  quotation_number?: string;
  quoted_by?: string;
  quoted_at: string;
  currency: string;
  incoterm?: string;
  payment_terms?: string;
  delivery_terms?: string;
  lead_time_days?: number;
  valid_from?: string;
  valid_until?: string;
  total_amount?: number;
  status: 'received' | 'under_review' | 'selected' | 'accepted' | 'rejected' | 'expired';
  quality_score?: number;
  price_score?: number;
  delivery_score?: number;
  overall_score?: number;
  notes?: string;
  ai_analysis?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// 报价明细
export interface RFQQuotationItem {
  id: string;
  quotation_id: string;
  product_id?: string;
  product_name: string;
  product_description?: string;
  specifications?: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
  moq?: number;
  lead_time_days?: number;
  origin_country?: string;
  is_selected: boolean;
  selection_reason?: string;
  notes?: string;
  created_at: string;
}

// 产品选择记录
export interface RFQProductSelection {
  id: string;
  rfq_id: string;
  product_id?: string;
  rfq_item_id?: string;
  selected_quotation_id: string;
  selected_quotation_item_id: string;
  selected_supplier_id: string;
  unit_price: number;
  currency: string;
  selection_reason?: string;
  selection_notes?: string;
  selected_by: string;
  selected_at: string;
}

// ==================== 扩展类型 ====================

// RFQ 详情（包含关联数据）
export interface RFQDetail extends RFQ {
  project?: {
    id: string;
    name: string;
    project_number: string;
  };
  customer?: {
    id: string;
    name: string;
    email: string;
  };
  items: RFQItem[];
  suppliers: Array<RFQSupplier & {
    supplier: {
      id: string;
      name: string;
      email: string;
    };
  }>;
  quotations: Array<RFQQuotation & {
    supplier: {
      id: string;
      name: string;
    };
    items: RFQQuotationItem[];
  }>;
  selections: Array<RFQProductSelection & {
    rfq_item: RFQItem;
    supplier: {
      id: string;
      name: string;
    };
  }>;
}
```

### 🔧 React Hooks

#### 1. 获取 RFQ 列表

```typescript
import { useQuery } from '@tanstack/react-query';

export function useRFQList(filters?: {
  status?: string;
  project_id?: string;
  page?: number;
  pageSize?: number;
}) {
  return useQuery({
    queryKey: ['rfqs', filters],
    queryFn: () => fetchRFQs(filters)
  });
}

// 使用示例
function RFQListPage() {
  const { data, isLoading } = useRFQList({
    status: 'sent',
    page: 1,
    pageSize: 20
  });
  
  if (isLoading) return <Loading />;
  
  return (
    <div>
      {data?.data.map(rfq => (
        <RFQCard key={rfq.id} rfq={rfq} />
      ))}
    </div>
  );
}
```

#### 2. 获取 RFQ 详情

```typescript
export function useRFQDetail(id: string) {
  return useQuery({
    queryKey: ['rfq', id],
    queryFn: () => fetchRFQDetail(id),
    enabled: !!id
  });
}

// 使用示例
function RFQDetailPage({ id }: { id: string }) {
  const { data: rfq, isLoading } = useRFQDetail(id);
  
  if (isLoading) return <Loading />;
  if (!rfq) return <NotFound />;
  
  return (
    <div>
      <RFQHeader rfq={rfq} />
      <RFQItemsTable items={rfq.items} /> {/* ⭐ 产品明细 */}
      <RFQQuotationsTable quotations={rfq.quotations} />
    </div>
  );
}
```

#### 3. 创建 RFQ

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';

export function useCreateRFQ() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: createRFQ,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rfqs'] });
    }
  });
}

// 使用示例
function CreateRFQForm() {
  const createMutation = useCreateRFQ();
  
  const handleSubmit = async (data: CreateRFQRequest) => {
    await createMutation.mutateAsync(data);
    router.push('/rfqs');
  };
  
  return <RFQForm onSubmit={handleSubmit} />;
}
```

### 🎯 UI 组件示例

#### 1. RFQ 产品列表

```tsx
interface RFQItemsTableProps {
  items: RFQItem[];
  editable?: boolean;
  onUpdate?: (items: RFQItem[]) => void;
}

export function RFQItemsTable({ items, editable, onUpdate }: RFQItemsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>序号</TableHead>
          <TableHead>产品名称</TableHead>
          <TableHead>SKU</TableHead>
          <TableHead>Part Number</TableHead>
          <TableHead>数量</TableHead>
          <TableHead>单位</TableHead>
          <TableHead>目标价格</TableHead>
          <TableHead>备注</TableHead>
          {editable && <TableHead>操作</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item, index) => (
          <TableRow key={item.id}>
            <TableCell>{index + 1}</TableCell>
            <TableCell>
              <div>
                <div className="font-medium">{item.product_name}</div>
                {item.product_name_cn && (
                  <div className="text-sm text-gray-500">{item.product_name_cn}</div>
                )}
              </div>
            </TableCell>
            <TableCell>{item.sku || '-'}</TableCell>
            <TableCell>{item.part_number || '-'}</TableCell>
            <TableCell>{item.quantity}</TableCell>
            <TableCell>{item.unit}</TableCell>
            <TableCell>
              {item.target_price && (
                <span>{item.currency} {item.target_price.toFixed(2)}</span>
              )}
            </TableCell>
            <TableCell>{item.remarks}</TableCell>
            {editable && (
              <TableCell>
                <Button variant="ghost" size="sm">编辑</Button>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

#### 2. 报价比较表

```tsx
interface QuotationComparisonProps {
  rfq: RFQDetail;
}

export function QuotationComparison({ rfq }: QuotationComparisonProps) {
  const groupedByProduct = useMemo(() => {
    // 按产品分组显示各供应商报价
    return rfq.items.map(item => ({
      item,
      quotations: rfq.quotations.flatMap(q => 
        q.items
          .filter(qi => qi.product_name === item.product_name)
          .map(qi => ({ ...qi, supplier: q.supplier, quotation_id: q.id }))
      )
    }));
  }, [rfq]);
  
  return (
    <div className="space-y-6">
      {groupedByProduct.map(({ item, quotations }) => (
        <Card key={item.id}>
          <CardHeader>
            <CardTitle>{item.product_name}</CardTitle>
            <CardDescription>
              数量: {item.quantity} {item.unit}
              {item.sku && ` | SKU: ${item.sku}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>供应商</TableHead>
                  <TableHead>单价</TableHead>
                  <TableHead>总价</TableHead>
                  <TableHead>MOQ</TableHead>
                  <TableHead>交期</TableHead>
                  <TableHead>评分</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quotations.map(q => (
                  <TableRow key={q.id}>
                    <TableCell>{q.supplier.name}</TableCell>
                    <TableCell>{q.unit_price}</TableCell>
                    <TableCell>{q.total_price}</TableCell>
                    <TableCell>{q.moq || '-'}</TableCell>
                    <TableCell>{q.lead_time_days} 天</TableCell>
                    <TableCell>
                      {/* 显示评分 */}
                    </TableCell>
                    <TableCell>
                      <Button onClick={() => selectQuotation(item.id, q)}>
                        选择
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

---

## 查询示例

### SQL 查询

#### 1. 获取 RFQ 及其所有产品

```sql
SELECT 
  r.*,
  json_agg(
    json_build_object(
      'id', i.id,
      'product_name', i.product_name,
      'sku', i.sku,
      'part_number', i.part_number,
      'quantity', i.quantity,
      'unit', i.unit,
      'target_price', i.target_price
    ) ORDER BY i.sort_order
  ) AS items
FROM rfqs r
LEFT JOIN rfq_items i ON i.rfq_id = r.id
WHERE r.id = 'rfq-id-here'
GROUP BY r.id;
```

#### 2. 获取某个产品的所有供应商报价

```sql
SELECT 
  s.name AS supplier_name,
  qi.unit_price,
  qi.total_price,
  qi.moq,
  qi.lead_time_days,
  q.overall_score
FROM rfq_items ri
JOIN rfq_quotation_items qi ON qi.product_name = ri.product_name
JOIN rfq_quotations q ON q.id = qi.quotation_id
JOIN suppliers s ON s.id = q.supplier_id
WHERE ri.rfq_id = 'rfq-id'
  AND ri.id = 'item-id'
ORDER BY qi.unit_price ASC;
```

#### 3. 统计 RFQ 响应情况

```sql
SELECT 
  r.rfq_number,
  r.title,
  COUNT(DISTINCT rs.supplier_id) AS total_suppliers,
  COUNT(DISTINCT CASE WHEN rs.reply_status = 'replied' THEN rs.supplier_id END) AS replied_count,
  COUNT(DISTINCT q.id) AS quotation_count
FROM rfqs r
LEFT JOIN rfq_suppliers rs ON rs.rfq_id = r.id
LEFT JOIN rfq_quotations q ON q.rfq_id = r.id
WHERE r.status IN ('sent', 'quoted')
GROUP BY r.id, r.rfq_number, r.title;
```

---

## ✅ 最佳实践

### 1. 数据完整性

- ✅ 始终从 `rfq_items` 表获取产品数据
- ✅ 不要尝试访问 `rfqs.items` JSONB 字段（不存在）
- ✅ 使用事务处理复杂操作

### 2. 性能优化

- ✅ 使用索引优化查询
- ✅ 避免 N+1 查询问题
- ✅ 使用分页加载大数据集

### 3. 用户体验

- ✅ 实时更新报价状态
- ✅ 提供 AI 比价分析
- ✅ 支持批量操作

### 4. 安全性

- ✅ 使用 RLS 策略保护数据
- ✅ 验证用户权限
- ✅ 记录操作日志

---

## 📚 相关文档

- [RFQ 最终架构](./RFQ_FINAL_ARCHITECTURE.md)
- [API 开发规范](../development/API_GUIDELINES.md)
- [前端开发规范](../development/FRONTEND_GUIDELINES.md)

---

**文档生成时间：** 2025-11-28  
**数据库重置成功** ✅  
**RFQ 架构验证通过** ✅
