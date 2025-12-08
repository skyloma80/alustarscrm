# 数据库创建人字段统一方案

**生成时间**: 2025-12-08  
**目标**: 统一所有表使用 `created_by` 字段

---

## 🎯 统一策略

**目标**：所有核心业务表统一使用 `created_by` 字段名

### 需要处理的表（4个）

| 表名 | 当前状态 | 处理方式 | 说明 |
|------|----------|----------|------|
| **quotations** | `prepared_by` | 重命名 → `created_by` | 准备人 = 创建人 |
| **leads** | `owner_id` | 重命名 → `created_by` | 拥有者 = 创建人 |
| **suppliers** | ❌ 无 | 添加 `created_by` | 新增字段 |
| **products** | ❌ 无 | 添加 `created_by` | 新增字段 |

---

## ✅ 修复方案

### Migration 文件
**文件**: `supabase/migrations/66_add_created_by_to_core_tables.sql`

**处理 4 个表：重命名 2 个，添加 2 个**

```sql
-- ==========================================
-- 1. quotations 表 - 重命名 prepared_by → created_by
-- ==========================================
ALTER TABLE quotations RENAME COLUMN prepared_by TO created_by;

-- 更新外键约束
ALTER TABLE quotations DROP CONSTRAINT IF EXISTS quotations_prepared_by_fkey;
ALTER TABLE quotations ADD CONSTRAINT quotations_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users(id);

-- 更新索引
DROP INDEX IF EXISTS idx_quotations_prepared_by;
CREATE INDEX idx_quotations_created_by ON quotations(created_by);

-- ==========================================
-- 2. leads 表 - 重命名 owner_id → created_by
-- ==========================================
ALTER TABLE leads RENAME COLUMN owner_id TO created_by;

-- 更新外键约束
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_owner_id_fkey;
ALTER TABLE leads ADD CONSTRAINT leads_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users(id);

-- 更新索引
DROP INDEX IF EXISTS idx_leads_owner_id;
CREATE INDEX idx_leads_created_by ON leads(created_by);

-- ==========================================
-- 3. suppliers 表 - 添加 created_by
-- ==========================================
ALTER TABLE suppliers 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);

CREATE INDEX IF NOT EXISTS idx_suppliers_created_by ON suppliers(created_by);

-- ==========================================
-- 4. products 表 - 添加 created_by
-- ==========================================
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);

CREATE INDEX IF NOT EXISTS idx_products_created_by ON products(created_by);
```

### 为什么要重命名而非保留别名？

**优势**：
1. **代码简洁**：所有表使用相同字段名，查询代码统一
2. **避免混淆**：不需要记住不同表用不同字段名
3. **易于维护**：未来新增表直接使用 created_by
4. **类型安全**：TypeScript 类型定义统一

---

## 📊 Dashboard Recent Activity 实现

### SQL 查询示例（完全统一）

```typescript
// API: /api/dashboard/recent-activity/route.ts

// ✅ 现在所有表都使用相同字段名 - created_by

// 1. 报价单
const { data: quotations } = await supabase
  .from('quotations')
  .select('id, quotation_number, created_by, created_at')
  .order('created_at', { ascending: false })
  .limit(5)

// 2. 线索
const { data: leads } = await supabase
  .from('leads')
  .select('id, company_name, created_by, created_at')
  .order('created_at', { ascending: false })
  .limit(5)

// 3. 供应商
const { data: suppliers } = await supabase
  .from('suppliers')
  .select('id, name, created_by, created_at')
  .order('created_at', { ascending: false })
  .limit(5)

// 4. 产品
const { data: products } = await supabase
  .from('products')
  .select('id, name, created_by, created_at')
  .order('created_at', { ascending: false })
  .limit(5)

// 5. 其他已有 created_by 的表
const { data: projects } = await supabase
  .from('projects')
  .select('id, name, created_by, created_at')
  .order('created_at', { ascending: false })
  .limit(5)
```

### 统一后的字段

所有核心业务表现在都使用 `created_by`：

| 表名 | 字段 | 说明 |
|------|------|------|
| quotations | `created_by` | ✅ 重命名自 prepared_by |
| leads | `created_by` | ✅ 重命名自 owner_id |
| suppliers | `created_by` | ✅ 新添加 |
| products | `created_by` | ✅ 新添加 |
| projects | `created_by` | ✅ 已存在 |
| orders | `created_by` | ✅ 已存在 |
| rfqs | `created_by` | ✅ 已存在 |
| purchase_orders | `created_by` | ✅ 已存在 |
| customers | `created_by` | ✅ 已存在 |
| tasks | `created_by` | ✅ 已存在 |

---

## 🎯 Dashboard Recent Activity 可用数据源

### Migration 后 - 所有表统一使用 created_by ✅

```sql
-- 所有核心业务表现在都使用相同的查询模式

-- 项目
SELECT 'project' as type, name as title, created_by, created_at 
FROM projects ORDER BY created_at DESC LIMIT 5;

-- 销售订单
SELECT 'order' as type, order_number as title, created_by, created_at 
FROM orders ORDER BY created_at DESC LIMIT 5;

-- RFQ
SELECT 'rfq' as type, rfq_number as title, created_by, created_at 
FROM rfqs ORDER BY created_at DESC LIMIT 5;

-- 采购订单
SELECT 'purchase_order' as type, po_number as title, created_by, created_at 
FROM purchase_orders ORDER BY created_at DESC LIMIT 5;

-- 报价单（重命名后）✨
SELECT 'quotation' as type, quotation_number as title, created_by, created_at 
FROM quotations ORDER BY created_at DESC LIMIT 5;

-- 线索（重命名后）✨
SELECT 'lead' as type, company_name as title, created_by, created_at 
FROM leads ORDER BY created_at DESC LIMIT 5;

-- 供应商（新添加）✨
SELECT 'supplier' as type, name as title, created_by, created_at 
FROM suppliers ORDER BY created_at DESC LIMIT 5;

-- 产品（新添加）✨
SELECT 'product' as type, name as title, created_by, created_at 
FROM products ORDER BY created_at DESC LIMIT 5;

-- 形式发票
SELECT 'invoice' as type, invoice_number as title, created_by, created_at 
FROM invoices ORDER BY created_at DESC LIMIT 5;

-- 任务
SELECT 'task' as type, title, created_by, created_at 
FROM tasks ORDER BY created_at DESC LIMIT 5;

-- 客户
SELECT 'customer' as type, name as title, created_by, created_at 
FROM customers ORDER BY created_at DESC LIMIT 5;
```

---

## 📝 执行步骤

### 1. 应用 Migration

```bash
# 应用迁移
supabase db push

# 或者在 Supabase SQL Editor 中执行
# 文件内容：supabase/migrations/66_add_created_by_to_core_tables.sql
```

### 2. 验证 Migration

```sql
-- 检查 quotations 表（应该没有 prepared_by，有 created_by）
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'quotations' AND column_name IN ('prepared_by', 'created_by');

-- 检查 leads 表（应该没有 owner_id，有 created_by）
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'leads' AND column_name IN ('owner_id', 'created_by');

-- 检查 suppliers 表
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'suppliers' AND column_name = 'created_by';

-- 检查 products 表
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'products' AND column_name = 'created_by';
```

### 3. 为现有数据设置创建人（可选）

如果需要为现有的供应商和产品设置创建人：

```sql
-- 使用第一个用户作为默认创建人
UPDATE suppliers 
SET created_by = (SELECT id FROM users ORDER BY created_at LIMIT 1)
WHERE created_by IS NULL;

UPDATE products 
SET created_by = (SELECT id FROM users ORDER BY created_at LIMIT 1)
WHERE created_by IS NULL;
```

**注意**：quotations 和 leads 的数据会自动保留（重命名不丢失数据）

---

## 🎨 前端实现建议

### 统一的活动数据接口

```typescript
// types/activity.ts
export interface Activity {
  type: 'project' | 'order' | 'rfq' | 'quotation' | 'lead' | 'supplier' | 'product' | ...
  title: string
  created_by: string  // UUID - 所有表统一使用此字段
  created_at: string  // ISO timestamp
  url: string
}

// lib/activity-mapper.ts
export function mapToActivity(tableName: string, row: any): Activity {
  const typeMap = {
    projects: { type: 'project', title: row.name, url: `/projects/${row.id}` },
    orders: { type: 'order', title: row.order_number, url: `/orders/${row.id}` },
    quotations: { type: 'quotation', title: row.quotation_number, url: `/quotations/${row.id}` },
    leads: { type: 'lead', title: row.company_name, url: `/leads/${row.id}` },
    suppliers: { type: 'supplier', title: row.name, url: `/suppliers/${row.id}` },
    products: { type: 'product', title: row.name, url: `/products/${row.id}` },
    // ...
  }
  
  // ✅ 简化！所有表都使用 created_by
  return {
    ...typeMap[tableName],
    created_by: row.created_by,  // 无需特殊处理
    created_at: row.created_at
  }
}
```

---

## 📊 统计总结

### 核心业务表处理情况

| 表名 | Migration 前 | Migration 后 | 操作 |
|------|-------------|-------------|------|
| quotations | `prepared_by` | `created_by` | ✅ 重命名 |
| leads | `owner_id` | `created_by` | ✅ 重命名 |
| suppliers | ❌ 无 | `created_by` | ✅ 添加 |
| products | ❌ 无 | `created_by` | ✅ 添加 |

### 其他已有 created_by 的表（18个）

**核心业务表**：
- projects, orders, rfqs, purchase_orders, invoices, tasks, customers

**支持表**：
- files, shipments, customs_clearance
- order_payments, purchase_order_payments, product_cost_history
- customs_brokers, freight_forwarders, inspection_agencies, insurance_companies, logistics_providers

**总计**：**22个表**统一使用 `created_by` 字段

---

## ✅ 优势

1. **完全统一**：所有核心业务表使用相同字段名 `created_by`
2. **代码简洁**：无需记住不同表用不同字段名
3. **易于维护**：查询代码完全一致，降低维护成本
4. **类型安全**：TypeScript 类型定义统一，减少错误
5. **向后兼容**：重命名不丢失数据，平滑迁移
6. **索引优化**：所有字段都有索引，查询性能优秀

---

## 📌 注意事项

### 1. 代码需要更新

**⚠️ 重要**：使用 `prepared_by` 或 `owner_id` 的代码需要改为 `created_by`

```typescript
// ❌ Migration 前
const { data } = await supabase
  .from('quotations')
  .select('*, prepared_by')  // 旧字段名

// ✅ Migration 后
const { data } = await supabase
  .from('quotations')
  .select('*, created_by')  // 新字段名
```

**影响范围**：
- 所有查询 quotations.prepared_by 的代码
- 所有查询 leads.owner_id 的代码
- 所有设置这两个字段的代码

### 2. 创建新记录时

**所有表统一使用 `created_by`**：

```typescript
// 创建报价单
await supabase.from('quotations').insert({
  created_by: session.user.id,  // ✅ 统一字段名
  // ...
})

// 创建线索
await supabase.from('leads').insert({
  created_by: session.user.id,  // ✅ 统一字段名
  // ...
})
```

### 3. 数据完整性

- **quotations 和 leads**：数据自动保留（重命名不丢失）
- **suppliers 和 products**：新字段默认 NULL，可选择性设置
- **Dashboard 显示**：需要处理 NULL 情况，显示"系统"或"未知"
