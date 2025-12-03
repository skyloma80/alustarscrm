# 📦 销售订单管理模块 - 开发文档

## 📋 目录
- [1. 概述](#1-概述)
- [2. 业务流程](#2-业务流程)
- [3. 数据库设计](#3-数据库设计)
- [4. API 设计](#4-api-设计)
- [5. 页面设计](#5-页面设计)
- [6. 可复用组件](#6-可复用组件)
- [7. 开发任务清单](#7-开发任务清单)

---

## 1. 概述

### 1.1 模块定位
销售订单（Sales Orders）是客户接受报价单后，正式下单的业务单据。它是报价单的下游，是销售流程的最后一环。

### 1.2 业务场景
```
客户询价 (RFQ) → 供应商报价 → 生成报价单 (Quotation) → 客户接受 → 生成销售订单 (Sales Order) → 交付
```

### 1.3 核心功能
- ✅ 从报价单转换创建订单
- ✅ 订单列表（搜索、筛选、排序）
- ✅ 订单详情（查看、编辑）
- ✅ 订单状态管理
- ✅ PDF 导出（中英文）
- ✅ 网盘自动存储
- ✅ 关联采购订单

---

## 2. 业务流程

### 2.1 订单创建流程

#### 方式1：从报价单转换（主要方式）
```
报价单详情页 → 点击"转销售订单" → 自动填充数据 → 调整信息 → 创建订单

数据关联关系：
quotation.customer_id    → order.customer_id
quotation.customer_name  → order.customer_name
quotation.project_id     → order.project_id
quotation.id            → order.quotation_id (关联标记)
quotation_items         → order_items (产品明细复制)
```

**自动填充字段**：
- ✅ **客户关联**: `customer_id`, `customer_name` 从报价单继承
- ✅ **项目关联**: `project_id` 从报价单继承
- ✅ **报价关联**: `quotation_id` 记录来源报价单
- ✅ 产品明细（从 `quotation_items` 复制到 `order_items`）
- ✅ 定价信息（单价、币种、总价）
- ✅ 贸易条款（Incoterm、港口、运输方式、付款条款）

#### 方式2：手动创建（备用）
```
订单列表页 → 点击"New Order" → 选择客户 → 选择项目 → 添加产品 → 创建订单

数据关联关系：
用户选择客户        → order.customer_id + customer_name
用户选择项目        → order.project_id (必须属于所选客户)
order.quotation_id  → NULL (无报价单关联)
```

**手动输入要求**：
- ✅ **必选客户**: 先选择客户，才能选择该客户的项目
- ✅ **必选项目**: 项目列表根据所选客户自动过滤
- ✅ **无报价关联**: `quotation_id` 为空
- ✅ 手动添加产品和价格
- ✅ 手动填写贸易条款

### 2.2 订单状态流转

```
draft（草稿）→ confirmed（已确认）→ in_production（生产中）→ ready_to_ship（待发货）→ shipped（已发货）→ delivered（已交付）→ completed（已完成）
                                    ↓
                                cancelled（已取消）
```

**状态说明**：
- **draft**: 初始状态，可编辑
- **confirmed**: 客户确认订单，开始执行
- **in_production**: 供应商生产中
- **ready_to_ship**: 产品ready，等待发货
- **shipped**: 已发货，物流中
- **delivered**: 客户已收货
- **completed**: 订单完成，可关闭
- **cancelled**: 订单取消

### 2.3 关联业务

**上游关联**：
- 报价单（Quotation）- 订单从报价单转换而来

**下游关联**：
- 采购订单（Purchase Orders）- 为完成销售订单而向供应商采购
- 发货单（Shipments）- 订单发货记录
- 发票（Invoices）- 订单开票记录

---

## 3. 数据库设计

### 3.1 主表：orders

**已存在的表结构**（从 `01_complete_schema.sql`）：

```sql
CREATE TABLE IF NOT EXISTS "public"."orders" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "order_number" "text" NOT NULL,
    "project_id" "text" NOT NULL,
    "customer_id" "text" NOT NULL,
    "customer_name" "text" NOT NULL,
    "quotation_id" "text",  -- 关联的报价单
    "status" "text" DEFAULT 'draft'::"text",
    "currency" "text" DEFAULT 'CNY'::"text",
    "exchange_rate" numeric(10,4) DEFAULT 1.0,
    
    -- 贸易条款字段
    "incoterm" "text" DEFAULT 'FOB'::"text",
    "port_of_loading" "text",
    "port_of_destination" "text",
    "shipping_method" "text",
    "payment_term" "text" DEFAULT 'T/T'::"text",
    
    -- 金额字段
    "total_amount" numeric(15,2) NOT NULL,
    "paid_amount" numeric(15,2) DEFAULT 0,
    
    -- 日期字段
    "order_date" timestamp with time zone DEFAULT "now"(),
    "expected_delivery_date" timestamp with time zone,
    "actual_delivery_date" timestamp with time zone,
    
    -- 其他字段
    "notes" "text",
    "created_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    
    CONSTRAINT "orders_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "orders_status_check" CHECK (
        "status" IN ('draft', 'confirmed', 'in_production', 'ready_to_ship', 'shipped', 'delivered', 'completed', 'cancelled')
    )
);
```

**字段说明**：
- **基本信息**: order_number, customer_id, customer_name, project_id
- **贸易条款**: incoterm, port_of_loading, port_of_destination, shipping_method, payment_term
- **金额管理**: total_amount, paid_amount, currency, exchange_rate
- **日期追踪**: order_date, expected_delivery_date, actual_delivery_date
- **状态约束**: 使用 CHECK 限制状态值，与其他模块保持一致（小写+下划线）

### 3.2 明细表：order_items

**需要创建**：

```sql
CREATE TABLE IF NOT EXISTS "public"."order_items" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "order_id" "text" NOT NULL,
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "product_name_cn" "text",
    "description" "text",
    "sku" "text",
    "part_number" "text",
    "quantity" numeric(15,3) NOT NULL,
    "unit" "text" DEFAULT 'pcs'::"text",
    "unit_price" numeric(15,2) NOT NULL,
    "currency" "text" DEFAULT 'CNY'::"text",
    "subtotal" numeric(15,2) NOT NULL,
    "sort_order" integer DEFAULT 0,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") 
        REFERENCES "public"."orders"("id") ON DELETE CASCADE
);
```

### 3.3 外键关系与关联说明

#### 关联关系图
```
customers (客户)
    ↓ 1:N
projects (项目)
    ↓ 1:N
orders (销售订单)
    ↓ 1:N
order_items (订单明细)
```

#### 详细关联说明

**1. 订单 → 项目（必需关联）**
```sql
ALTER TABLE "public"."orders" 
    ADD CONSTRAINT "orders_project_id_fkey" FOREIGN KEY ("project_id") 
        REFERENCES "public"."projects"("id") ON DELETE RESTRICT;
```
- **关系**: 每个订单必须属于一个项目
- **删除策略**: RESTRICT（不允许删除有订单的项目）
- **业务逻辑**: 
  - 项目是订单的核心维度，用于组织和追踪业务
  - 一个项目可以有多个订单（如分批订单、追加订单）
  - 项目包含了产品范围、交付要求等业务上下文

**2. 订单 → 客户（必需关联）**
```sql
ALTER TABLE "public"."orders" 
    ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") 
        REFERENCES "public"."customers"("id") ON DELETE RESTRICT;
```
- **关系**: 每个订单必须属于一个客户
- **删除策略**: RESTRICT（不允许删除有订单的客户）
- **业务逻辑**:
  - 客户是订单的付款方和收货方
  - 用于统计客户订单历史、销售额等
  - 虽然项目已关联客户，但订单直接存储 `customer_id` 和 `customer_name` 方便查询

**3. 订单 → 报价单（可选关联）**
```sql
ALTER TABLE "public"."orders" 
    ADD CONSTRAINT "orders_quotation_id_fkey" FOREIGN KEY ("quotation_id") 
        REFERENCES "public"."quotations"("id") ON DELETE SET NULL;
```
- **关系**: 订单可以从报价单转换而来
- **删除策略**: SET NULL（删除报价单时，订单保留但取消关联）
- **业务逻辑**:
  - 报价单被客户接受后可转换为销售订单
  - 从报价单转换时自动继承：客户、项目、产品明细、价格、贸易条款
  - 也支持手动创建订单（不关联报价单）

#### 关联字段说明

在 `orders` 表中：
- `project_id` (必填): 项目ID，关联到 `projects.id`
- `customer_id` (必填): 客户ID，关联到 `customers.id`
- `customer_name` (必填): 客户名称，冗余字段，提高查询性能
- `quotation_id` (可选): 报价单ID，关联到 `quotations.id`

**为什么同时存储 customer_id 和 customer_name？**
1. **性能优化**: 列表页直接显示客户名称，避免 JOIN 查询
2. **数据快照**: 记录下单时的客户名称，即使客户更名也不影响历史记录
3. **查询便利**: 支持客户名称全文搜索

#### 实际业务场景示例

**场景1：从报价单转换创建订单**
```
1. 客户 "EEG Electronics" 发起询价
2. 创建项目 "Industrial Machinery Import Deal" (已关联客户)
3. 创建报价单 QUO-2025-00001 (关联项目和客户)
4. 客户接受报价
5. 点击"转换为订单" → 创建订单 ORD-2025-00001
   - 自动填充: customer_id = EEG的ID
   - 自动填充: customer_name = "EEG Electronics"
   - 自动填充: project_id = 项目ID
   - 自动填充: quotation_id = QUO-2025-00001的ID
   - 继承: 产品明细、价格、贸易条款
```

**场景2：手动创建订单**
```
1. 进入 /orders/new
2. 选择客户 "EEG Electronics" → 自动加载该客户的项目列表
3. 选择项目 "Industrial Machinery Import Deal"
4. 手动添加产品、输入价格和贸易条款
5. 保存订单 ORD-2025-00002
   - customer_id = EEG的ID
   - customer_name = "EEG Electronics"
   - project_id = 项目ID
   - quotation_id = NULL (无报价单关联)
```

**场景3：查询某客户的所有订单**
```sql
-- 方式1: 通过 customer_id 查询（推荐）
SELECT * FROM orders WHERE customer_id = 'customer-uuid-xxx';

-- 方式2: 通过 customer_name 搜索
SELECT * FROM orders WHERE customer_name ILIKE '%EEG%';

-- 方式3: 关联查询获取更多客户信息
SELECT o.*, c.contact_person, c.email 
FROM orders o
JOIN customers c ON o.customer_id = c.id
WHERE o.customer_id = 'customer-uuid-xxx';
```

**场景4：查询某项目的所有订单**
```sql
-- 查询项目订单及统计
SELECT 
    o.*,
    COUNT(oi.id) as product_count,
    SUM(o.total_amount) as total_value
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
WHERE o.project_id = 'project-uuid-xxx'
GROUP BY o.id;
```

### 3.4 索引

```sql
-- orders 表索引
CREATE INDEX "idx_orders_order_number" ON "public"."orders" ("order_number");
CREATE INDEX "idx_orders_customer_id" ON "public"."orders" ("customer_id");
CREATE INDEX "idx_orders_project_id" ON "public"."orders" ("project_id");
CREATE INDEX "idx_orders_quotation_id" ON "public"."orders" ("quotation_id");
CREATE INDEX "idx_orders_status" ON "public"."orders" ("status");
CREATE INDEX "idx_orders_order_date" ON "public"."orders" ("order_date");
CREATE INDEX "idx_orders_incoterm" ON "public"."orders" ("incoterm");
CREATE INDEX "idx_orders_payment_term" ON "public"."orders" ("payment_term");

-- order_items 表索引
CREATE INDEX "idx_order_items_order_id" ON "public"."order_items" ("order_id");
CREATE INDEX "idx_order_items_product_id" ON "public"."order_items" ("product_id");
CREATE INDEX "idx_order_items_sku" ON "public"."order_items" ("sku");
```

**索引说明**：
- 基本查询索引：order_number, customer_id, project_id, status, order_date
- 关联查询索引：quotation_id（报价单关联）
- 贸易条款索引：incoterm, payment_term（常用筛选条件）
- 明细表索引：order_id（关联查询）、product_id, sku（产品查询）

### 3.5 触发器

```sql
-- 自动更新 updated_at
CREATE TRIGGER "update_orders_updated_at" 
    BEFORE UPDATE ON "public"."orders" 
    FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();

CREATE TRIGGER "update_order_items_updated_at" 
    BEFORE UPDATE ON "public"."order_items" 
    FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();
```

---

## 4. API 设计

### 4.1 API 路由结构

```
/api/orders/
├── route.ts              # GET (列表), POST (创建)
├── [id]/
│   ├── route.ts          # GET (详情), PUT (更新), DELETE (删除)
│   ├── pdf-zh/
│   │   └── route.ts      # GET (生成中文PDF)
│   ├── pdf-en/
│   │   └── route.ts      # GET (生成英文PDF)
│   ├── download/
│   │   └── route.ts      # GET (下载PDF，自动保存到网盘)
│   └── items/
│       └── route.ts      # GET (订单明细)
└── convert-from-quotation/
    └── route.ts          # POST (从报价单转换)
```

### 4.2 核心API详细设计

#### 4.2.1 GET /api/orders - 获取订单列表

**参考**：`/app/api/quotations/route.ts`

**请求参数**：
```typescript
{
  page?: number
  pageSize?: number
  search?: string       // 搜索订单号或客户名
  customer_id?: string
  project_id?: string
  status?: string
  date_from?: string
  date_to?: string
  sort_by?: string
  sort_order?: 'asc' | 'desc'
}
```

**响应**：
```typescript
{
  data: Order[]
  total: number
  page: number
  pageSize: number
}
```

#### 4.2.2 POST /api/orders - 创建订单

**请求体**：
```typescript
{
  order_number: string    // 自动生成 ORD-2025-00001
  project_id: string
  customer_id: string
  quotation_id?: string   // 如果从报价单转换
  status: string
  order_date: string
  delivery_date?: string
  payment_terms?: string
  shipping_method?: string
  notes?: string
  currency: string
  items: Array<{
    product_id?: string
    product_name: string
    product_name_cn?: string
    description?: string
    sku?: string
    part_number?: string
    quantity: number
    unit: string
    unit_price: number
    currency: string
    subtotal: number
    sort_order: number
  }>
}
```

#### 4.2.3 POST /api/orders/convert-from-quotation - 从报价单转换

**请求体**：
```typescript
{
  quotation_id: string
  adjustments?: {
    order_date?: string
    delivery_date?: string
    payment_terms?: string
    shipping_method?: string
    notes?: string
  }
}
```

**流程**：
1. 查询报价单及明细
2. 生成订单号（ORD-2025-XXXXX）
3. 复制报价单数据到订单
4. 复制报价单明细到订单明细
5. 计算总金额
6. 返回新订单ID

---

## 5. 页面设计

### 5.1 页面路由

```
/orders/                  # 订单列表
/orders/new               # 新建订单
/orders/[id]              # 订单详情
```

### 5.2 订单列表页（/orders/page.tsx）

**参考页面**：`/app/quotations/page.tsx`（配置化设计）

**布局**：
```
┌─────────────────────────────────────────────────────┐
│ 🏠 Home > Orders                      [+ New Order] │
├─────────────────────────────────────────────────────┤
│ [All] [draft] [confirmed] [shipped] [completed]... │  ← 状态标签
├─────────────────────────────────────────────────────┤
│ 🔍 [Search order number...]                         │
│ 📅 [Date Range] 👤 [Customer ▾] 📁 [Project ▾]     │  ← 筛选器
├─────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────┐ │
│ │ Order No. │ Customer  │ Date  │ Amount │ Status││ │
│ ├─────────────────────────────────────────────────┤ │
│ │ ORD-001   │ EEG       │ 12/01 │ ¥50K   │ 🟢   ││ │
│ │ ORD-002   │ ABC Corp  │ 12/02 │ ¥30K   │ 🟡   ││ │
│ └─────────────────────────────────────────────────┘ │
│                               [← Prev] [Next →]     │
└─────────────────────────────────────────────────────┘
```

**复用配置**：
```typescript
const CONFIG = {
  title: "Sales Orders",
  createButtonText: "New Order",
  createRoute: "/orders/new",
  table: "orders",
  idField: "id",
  search: {
    enabled: true,
    placeholder: "Search order number or customer name",
    fields: ["order_number", "customer_name"],
  },
  statusTabs: {
    enabled: true,
    field: "status",
    options: [
      { value: "all", label: "All Status" },
      { value: "draft", label: "Draft" },
      { value: "confirmed", label: "Confirmed" },
      { value: "in_production", label: "In Production" },
      { value: "ready_to_ship", label: "Ready to Ship" },
      { value: "shipped", label: "Shipped" },
      { value: "delivered", label: "Delivered" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
  },
  // ... filters, columns, etc.
}
```

### 5.3 订单详情页（/orders/[id]/page.tsx）

**参考页面**：`/app/quotations/[id]/page.tsx`

**布局**：
```
┌──────────────────────────────────────────────────────────┐
│ ← Back                                                    │
│                                                           │
│ 销售订单 #ORD-2025-00001                [编辑] [PDF]...│
│ 🟢 confirmed    Version 1    Created at 2025-12-03      │
├──────────────────────────────────────────────────────────┤
│ ┌────────── 订单信息 ──────────┐                         │
│ │ 订单号: ORD-2025-00001        │                         │
│ │ 客户: EEG                     │                         │
│ │ 项目: Industrial Machinery... │                         │
│ │ 订单日期: 2025-12-03          │                         │
│ │ 预计交货: 2025-12-30          │                         │
│ └────────────────────────────┘                         │
├──────────────────────────────────────────────────────────┤
│ 📋 贸易条款                                              │
│ ┌──────────────────────────────────────────────────────┐│
│ │ Incoterm: FOB                                        ││ │
│ │ 装货港: Shanghai Port                                 ││ │
│ │ 目的港: Los Angeles Port                             ││ │
│ │ 运输方式: Sea Freight                                ││ │
│ │ 付款条款: T/T 30% Deposit, 70% Before Shipment      ││ │
│ │ 汇率: 1.0000 (CNY)                                   ││ │
│ └──────────────────────────────────────────────────────┘│
├──────────────────────────────────────────────────────────┤
│ 📦 产品明细                                              │
│ ┌──────────────────────────────────────────────────────┐│
│ │ Product Name │ SKU │ Qty │ Unit Price │ Subtotal   ││ │
│ ├──────────────────────────────────────────────────────┤│
│ │ Product A    │ ... │ 100 │ ¥500       │ ¥50,000    ││ │
│ └──────────────────────────────────────────────────────┘│
│                                 小计: ¥50,000            │
│                                 总计: ¥50,000 CNY        │
├──────────────────────────────────────────────────────────┤
│ 📄 网盘中的订单PDF                                       │
│ 📁 ORD-2025-00001-zh.pdf  (120 KB)  2025/12/03         │
└──────────────────────────────────────────────────────────┘
```

**显示字段说明**：
- **基本信息**: 订单号、客户、项目、日期
- **贸易条款**: Incoterm、港口、运输方式、付款条款、汇率
- **产品明细**: 产品列表、数量、单价、小计
- **网盘文件**: 已保存的PDF文件列表
```

**功能按钮**：
- ✅ 编辑（draft状态）
- ✅ 下载PDF（中文）
- ✅ 下载PDF（英文）
- ✅ 关联采购订单（显示采购订单列表）
- ✅ 更改状态（状态流转按钮）

### 5.4 订单创建页（/orders/new/page.tsx）

**两种创建方式**：

#### 方式1：从报价单转换
```
URL: /orders/new?from=quotation&quotation_id=xxx

自动填充：
- 客户信息
- 项目信息
- 产品明细（从quotation_items）
- 价格信息
```

#### 方式2：手动创建
```
URL: /orders/new

用户选择：
- 选择客户
- 选择项目
- 添加产品
- 输入价格
```

**表单布局**（参考 quotations/new）：
```
┌────────── 基本信息 ──────────┐
│ 客户: [Select...]            │
│ 项目: [Select...]            │
│ 订单日期: [Date Picker]      │
│ 交货日期: [Date Picker]      │
│ 付款条款: [Select...]        │
│ 运输方式: [Select...]        │
└──────────────────────────────┘
┌────────── 产品明细 ──────────┐
│ [+ Add Product]              │
│ ┌──────────────────────────┐ │
│ │ Product │ Qty │ Price   │ │
│ ├──────────────────────────┤ │
│ │ ...                      │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
[Cancel] [Create Order]
```

---

## 6. 可复用组件

### 6.1 已有组件（直接复用）

| 组件 | 位置 | 用途 |
|------|------|------|
| MainLayout | `/components/layout/main-layout.tsx` | 页面布局 |
| Button, Input, Select | `/components/ui/*` | 基础UI组件 |
| Table | `/components/ui/table.tsx` | 表格展示 |
| Badge | `/components/ui/badge.tsx` | 状态标签 |
| Dialog | `/components/ui/dialog.tsx` | 对话框 |
| Calendar | `/components/ui/calendar.tsx` | 日期选择 |
| Card | `/components/ui/card.tsx` | 卡片容器 |

### 6.2 需要创建的新组件

#### 6.2.1 OrderForm 组件
```
/components/forms/order-form.tsx

功能：
- 订单信息表单
- 产品明细编辑
- 总价计算
- 表单验证
- 提交处理

参考：/components/forms/quotation-form.tsx
```

#### 6.2.2 OrderStatusBadge 组件
```
/components/orders/order-status-badge.tsx

功能：
- 状态颜色显示
- 状态图标
- 状态说明tooltip

复用：quotations 的状态徽章逻辑
```

#### 6.2.3 OrderItemsTable 组件
```
/components/orders/order-items-table.tsx

功能：
- 产品明细表格
- 小计计算
- 总价汇总
- 编辑/删除行（创建模式）

参考：quotation-items-table
```

### 6.3 工具函数（复用）

```typescript
// 文件路径生成
/lib/utils/file-paths.ts
- generateFilePathFromDB() ✅

// PDF生成
/lib/pdf/* (参考 quotations PDF生成逻辑)

// 数字格式化
/lib/utils.ts
- formatCurrency()
- formatNumber()
```

---

## 7. 开发任务清单

### Phase 1: 数据库与API（2-3天）

#### Task 1.1: 数据库迁移
- [ ] 创建迁移文件 `41_create_order_items_table.sql`
- [ ] 创建 order_items 表
- [ ] 添加外键约束
- [ ] 创建索引
- [ ] 添加触发器（updated_at）
- [ ] 测试迁移

#### Task 1.2: 订单号生成
- [ ] 实现订单号生成逻辑（ORD-2025-XXXXX）
- [ ] 参考 quotation_number 生成方式
- [ ] 添加序列号自增

#### Task 1.3: API - 列表与详情
- [ ] 创建 `/api/orders/route.ts`
  - [ ] GET - 列表查询（支持搜索、筛选、排序、分页）
  - [ ] POST - 创建订单
- [ ] 创建 `/api/orders/[id]/route.ts`
  - [ ] GET - 获取详情（包含明细、客户、项目）
  - [ ] PUT - 更新订单
  - [ ] DELETE - 删除订单

#### Task 1.4: API - 从报价单转换
- [ ] 创建 `/api/orders/convert-from-quotation/route.ts`
- [ ] 查询报价单数据
- [ ] 复制到订单表
- [ ] 复制明细到 order_items
- [ ] 计算总金额
- [ ] 返回新订单

#### Task 1.5: API - PDF生成
- [ ] 创建 `/api/orders/[id]/pdf-zh/route.ts`（中文PDF）
- [ ] 创建 `/api/orders/[id]/pdf-en/route.ts`（英文PDF）
- [ ] 创建 `/api/orders/[id]/download/route.ts`
  - [ ] 生成PDF
  - [ ] 自动保存到网盘（Supabase Storage）
  - [ ] 记录到 files 表
  - [ ] 返回下载流

---

### Phase 2: 前端组件（2-3天）

#### Task 2.1: OrderForm 组件
- [ ] 创建 `/components/forms/order-form.tsx`
- [ ] 实现基本信息表单
- [ ] 实现产品明细编辑
  - [ ] 添加产品行
  - [ ] 删除产品行
  - [ ] 数量/单价输入
  - [ ] 小计自动计算
- [ ] 总价计算
- [ ] 表单验证
- [ ] 提交处理

#### Task 2.2: 状态徽章组件
- [ ] 创建 `/components/orders/order-status-badge.tsx`
- [ ] 定义状态颜色映射
- [ ] 添加状态图标
- [ ] 支持不同尺寸

#### Task 2.3: 明细表格组件
- [ ] 创建 `/components/orders/order-items-table.tsx`
- [ ] 显示产品明细
- [ ] 小计列
- [ ] 总价汇总
- [ ] 支持编辑模式（新建页面）
- [ ] 支持只读模式（详情页面）

---

### Phase 3: 页面开发（3-4天）

#### Task 3.1: 订单列表页
- [ ] 创建 `/app/orders/page.tsx`
- [ ] 复用 quotations 的配置化设计
- [ ] 实现搜索功能
- [ ] 实现状态标签筛选
- [ ] 实现高级筛选（客户、项目、日期）
- [ ] 实现表格显示
- [ ] 实现分页
- [ ] 实现排序
- [ ] 添加操作按钮（查看、编辑）

#### Task 3.2: 订单详情页
- [ ] 创建 `/app/orders/[id]/page.tsx`
- [ ] 显示订单基本信息
- [ ] 显示产品明细表格
- [ ] 显示网盘PDF列表
- [ ] 添加功能按钮：
  - [ ] 编辑按钮（draft状态）
  - [ ] PDF下载按钮（中文/英文）
  - [ ] 预览PDF（从网盘打开）
  - [ ] 状态更新按钮
- [ ] 显示关联信息：
  - [ ] 关联的报价单
  - [ ] 关联的采购订单

#### Task 3.3: 订单创建页
- [ ] 创建 `/app/orders/new/page.tsx`
- [ ] 支持从报价单转换（URL参数）
  - [ ] 读取 quotation_id 参数
  - [ ] 自动填充表单
- [ ] 支持手动创建
  - [ ] 客户选择
  - [ ] 项目选择
  - [ ] 产品添加
- [ ] 集成 OrderForm 组件
- [ ] 提交处理
- [ ] 成功后跳转到详情页

#### Task 3.4: 编辑页面
- [ ] 创建 `/app/orders/[id]/edit/page.tsx`
- [ ] 加载现有订单数据
- [ ] 复用 OrderForm 组件
- [ ] 实现更新功能
- [ ] 权限控制（只有draft可编辑）

---

### Phase 4: 网盘集成（1天）

#### Task 4.1: 文件路径生成
- [ ] 订单PDF路径：`客户/项目/orders/ORD编号/Order-ORD-xxx-zh.pdf`
- [ ] 复用 `generateFilePathFromDB()`
- [ ] 测试路径生成

#### Task 4.2: 文件树导航
- [ ] 更新 `/components/files/file-tree-nav.tsx`
- [ ] 为 orders 文件夹添加子目录（已完成✅）
- [ ] 测试网盘显示

#### Task 4.3: PDF自动保存
- [ ] 在 download API中实现
- [ ] 上传到 Supabase Storage
- [ ] 保存记录到 files 表
- [ ] 测试端到端流程

---

### Phase 5: 集成与测试（1-2天）

#### Task 5.1: 报价单集成
- [ ] 报价单详情页添加"转销售订单"按钮✅
- [ ] 点击跳转到订单创建页
- [ ] 测试数据自动填充

#### Task 5.2: 导航菜单
- [ ] 更新主导航添加 Orders 入口
- [ ] 更新项目详情页添加 Orders 标签
- [ ] 测试导航跳转

#### Task 5.3: 权限控制
- [ ] 添加 RLS 策略（如需要）
- [ ] 测试不同用户权限

#### Task 5.4: 端到端测试
- [ ] 创建订单流程测试
- [ ] 编辑订单流程测试
- [ ] PDF生成和下载测试
- [ ] 网盘存储测试
- [ ] 状态流转测试

---

### Phase 6: 优化与文档（1天）

#### Task 6.1: 性能优化
- [ ] 列表页查询优化
- [ ] 添加必要的索引
- [ ] 图片/PDF懒加载

#### Task 6.2: 用户体验优化
- [ ] 加载状态提示
- [ ] 错误处理和提示
- [ ] 成功反馈（Toast）
- [ ] 表单验证提示

#### Task 6.3: 文档更新
- [ ] 更新 README
- [ ] 添加使用说明
- [ ] 更新项目架构文档

---

## 8. 技术要点

### 8.1 状态管理
```typescript
// 使用 React Hooks
const [orders, setOrders] = useState([])
const [loading, setLoading] = useState(false)
const [selectedStatus, setSelectedStatus] = useState('all')
```

### 8.2 数据查询示例
```typescript
// 订单列表查询（带关联）
const { data, error } = await supabase
  .from('orders')
  .select(`
    *,
    customers (id, name, short_name),
    projects (id, name),
    quotations (id, quotation_number)
  `)
  .order('order_date', { ascending: false })
```

### 8.3 PDF生成（复用quotations逻辑）
```typescript
// 参考 /api/quotations/[id]/pdf-zh/route.ts
import { generateOrderPDF } from '@/lib/pdf/order-pdf'

const pdfBuffer = await generateOrderPDF(orderData, 'zh')
```

### 8.4 文件保存到网盘
```typescript
// 参考 /api/quotations/[id]/download/route.ts
const { path: filePath } = await generateFilePathFromDB({
  scope: 'order',
  refId: orderId,
  category: 'order',
  fileName: `Order-${orderNumber}-zh.pdf`,
  supabase: supabaseServer
})

// 上传到 Storage
await supabase.storage
  .from('documents')
  .upload(filePath, pdfBuffer, { contentType: 'application/pdf' })

// 保存记录
await supabase.from('files').insert({
  name: fileName,
  path: filePath,
  size: pdfBuffer.length,
  type: 'application/pdf',
  scope: 'order',
  ref_id: orderId,
  // ...
})
```

---

## 9. 注意事项

### 9.1 数据一致性
- ✅ 订单明细使用独立表（order_items）
- ✅ 避免使用 JSONB 存储明细
- ✅ 使用事务确保订单和明细同时创建成功

### 9.2 订单号生成
- ✅ 格式：ORD-YYYY-XXXXX
- ✅ 确保唯一性
- ✅ 使用数据库序列或函数生成

### 9.3 状态流转控制
- ✅ 定义明确的状态流转规则
- ✅ 某些状态不可逆（如completed、cancelled）
- ✅ 前端和后端都要验证状态转换合法性

### 9.4 PDF生成性能
- ✅ 使用流式生成
- ✅ 大数据量分页处理
- ✅ 添加缓存机制（网盘已保存的PDF直接返回）

### 9.5 权限控制
- ✅ draft状态才能编辑
- ✅ 某些角色才能取消订单
- ✅ 所有用户可查看

---

## 10. 测试用例

### 10.1 单元测试
- [ ] 订单号生成函数
- [ ] 总价计算函数
- [ ] 状态流转验证函数

### 10.2 集成测试
- [ ] API端点测试
- [ ] 数据库操作测试
- [ ] PDF生成测试

### 10.3 E2E测试
- [ ] 创建订单完整流程
- [ ] 从报价单转换流程
- [ ] PDF下载和网盘保存流程
- [ ] 状态更新流程

---

## 11. 时间估算

| 阶段 | 预计时间 | 说明 |
|------|---------|------|
| Phase 1: 数据库与API | 2-3天 | 数据库设计、API开发 |
| Phase 2: 前端组件 | 2-3天 | 可复用组件开发 |
| Phase 3: 页面开发 | 3-4天 | 列表、详情、创建、编辑页面 |
| Phase 4: 网盘集成 | 1天 | PDF保存、文件树集成 |
| Phase 5: 集成与测试 | 1-2天 | 端到端测试、bug修复 |
| Phase 6: 优化与文档 | 1天 | 性能优化、文档完善 |
| **总计** | **10-14天** | 约2周时间 |

---

## 12. 参考资料

### 12.1 现有模块参考
- 📋 **报价单模块**：`/app/quotations/*`（最佳参考）
- 📦 **采购订单模块**：`/app/purchase-orders/*`
- 📝 **RFQ模块**：`/app/rfqs/*`

### 12.2 组件库参考
- shadcn/ui: https://ui.shadcn.com/
- Lucide Icons: https://lucide.dev/

### 12.3 数据库文档
- `/docs/database/*`
- `/supabase/migrations/*`

---

## 附录A：数据库迁移文件模板

```sql
-- /supabase/migrations/41_create_order_items_table.sql

-- 为 orders 表添加状态约束（如果不存在）
ALTER TABLE "public"."orders" DROP CONSTRAINT IF EXISTS "orders_status_check";
ALTER TABLE "public"."orders" ADD CONSTRAINT "orders_status_check" CHECK (
    "status" IN ('draft', 'confirmed', 'in_production', 'ready_to_ship', 'shipped', 'delivered', 'completed', 'cancelled')
);

-- 创建 order_items 表
CREATE TABLE IF NOT EXISTS "public"."order_items" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "order_id" "text" NOT NULL,
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "product_name_cn" "text",
    "description" "text",
    "sku" "text",
    "part_number" "text",
    "quantity" numeric(15,3) NOT NULL,
    "unit" "text" DEFAULT 'pcs'::"text",
    "unit_price" numeric(15,2) NOT NULL,
    "currency" "text" DEFAULT 'CNY'::"text",
    "subtotal" numeric(15,2) NOT NULL,
    "sort_order" integer DEFAULT 0,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") 
        REFERENCES "public"."orders"("id") ON DELETE CASCADE
);

-- 创建 orders 表的额外索引（如果不存在）
CREATE INDEX IF NOT EXISTS "idx_orders_incoterm" ON "public"."orders" ("incoterm");
CREATE INDEX IF NOT EXISTS "idx_orders_payment_term" ON "public"."orders" ("payment_term");

-- 创建 order_items 表索引
CREATE INDEX "idx_order_items_order_id" ON "public"."order_items" ("order_id");
CREATE INDEX "idx_order_items_product_id" ON "public"."order_items" ("product_id");
CREATE INDEX "idx_order_items_sku" ON "public"."order_items" ("sku");

-- 添加触发器
CREATE TRIGGER "update_order_items_updated_at" 
    BEFORE UPDATE ON "public"."order_items" 
    FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();

-- 添加注释
COMMENT ON TABLE "public"."order_items" IS '销售订单明细表';
COMMENT ON COLUMN "public"."order_items"."order_id" IS '订单ID';
COMMENT ON COLUMN "public"."order_items"."product_id" IS '产品ID（可选）';
COMMENT ON COLUMN "public"."order_items"."sku" IS '产品SKU';
COMMENT ON COLUMN "public"."order_items"."subtotal" IS '小计金额';
```

---

**文档版本**: v1.0  
**创建日期**: 2025-12-03  
**最后更新**: 2025-12-03  
**作者**: Development Team  
**状态**: ✅ Ready for Development
