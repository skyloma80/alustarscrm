# migrations-ordered 目录同步更新完成

**更新时间**: 2025-12-08  
**对应 Migration**: 66_add_created_by_to_core_tables.sql

---

## ✅ 已更新的表结构文件（4个）

| 文件 | 表名 | 修改内容 | 状态 |
|------|------|----------|------|
| `028_quotations.sql` | quotations | `prepared_by` → `created_by` | ✅ 已更新 |
| `022_leads.sql` | leads | `owner_id` → `created_by` | ✅ 已更新 |
| `018_suppliers.sql` | suppliers | 添加 `created_by` 字段 | ✅ 已更新 |
| `027_products.sql` | products | 添加 `created_by` 字段 | ✅ 已更新 |

---

## 📝 详细修改内容

### 1. quotations 表 (028_quotations.sql)

**字段修改**:
```sql
-- 修改前
prepared_by UUID NOT NULL,

-- 修改后
created_by UUID NOT NULL,
```

**外键约束修改**:
```sql
-- 修改前
ALTER TABLE quotations ADD CONSTRAINT quotations_prepared_by_fkey 
  FOREIGN KEY (prepared_by) REFERENCES users (id);

-- 修改后
ALTER TABLE quotations ADD CONSTRAINT quotations_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users (id);
```

**索引修改**:
```sql
-- 修改前
CREATE INDEX idx_quotations_prepared_by ON public.quotations USING btree (prepared_by);

-- 修改后
CREATE INDEX idx_quotations_created_by ON public.quotations USING btree (created_by);
```

---

### 2. leads 表 (022_leads.sql)

**字段修改**:
```sql
-- 修改前
owner_id UUID NOT NULL,

-- 修改后
created_by UUID NOT NULL,
```

**外键约束修改**:
```sql
-- 修改前
ALTER TABLE leads ADD CONSTRAINT leads_owner_id_fkey 
  FOREIGN KEY (owner_id) REFERENCES users (id);

-- 修改后
ALTER TABLE leads ADD CONSTRAINT leads_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users (id);
```

**索引修改**:
```sql
-- 修改前
CREATE INDEX idx_leads_owner_id ON public.leads USING btree (owner_id);

-- 修改后
CREATE INDEX idx_leads_created_by ON public.leads USING btree (created_by);
```

---

### 3. suppliers 表 (018_suppliers.sql)

**字段添加**:
```sql
-- 添加的字段
created_by UUID
```

**外键约束添加**:
```sql
-- 新增的外键约束
ALTER TABLE suppliers ADD CONSTRAINT suppliers_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users (id);
```

**索引添加**:
```sql
-- 新增的索引
CREATE INDEX idx_suppliers_created_by ON public.suppliers USING btree (created_by);
```

---

### 4. products 表 (027_products.sql)

**字段添加**:
```sql
-- 添加的字段
created_by UUID
```

**外键约束添加**:
```sql
-- 新增的外键约束
ALTER TABLE products ADD CONSTRAINT products_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users (id);
```

**索引添加**:
```sql
-- 新增的索引
CREATE INDEX idx_products_created_by ON public.products USING btree (created_by);
```

---

## 🔄 migrations-ordered 目录说明

### 目录作用

`docs/database/migrations-ordered/` 目录包含所有表的完整结构定义，用于：

1. **文档记录**: 保存每个表的完整 DDL 语句
2. **版本追踪**: 记录表结构的演变历史
3. **快速参考**: 查看表的当前完整结构
4. **重建数据库**: 可以通过这些文件重新创建数据库

### 更新规则

**⚠️ 重要**: 每次执行数据库迁移时，必须同步更新此目录下对应的表结构文件！

```
数据库 Migration
    ↓
应用到 Supabase
    ↓
同步更新 migrations-ordered 目录 ✅
```

---

## ✅ 验证步骤

### 1. 检查字段名

```sql
-- quotations 表
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'quotations' AND column_name IN ('prepared_by', 'created_by');
-- 应该只返回 created_by

-- leads 表
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'leads' AND column_name IN ('owner_id', 'created_by');
-- 应该只返回 created_by

-- suppliers 表
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'suppliers' AND column_name = 'created_by';
-- 应该返回 created_by

-- products 表
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'products' AND column_name = 'created_by';
-- 应该返回 created_by
```

### 2. 检查外键约束

```sql
-- 检查所有 created_by 的外键约束
SELECT 
  conname AS constraint_name,
  conrelid::regclass AS table_name
FROM pg_constraint
WHERE conname LIKE '%created_by_fkey'
ORDER BY conrelid::regclass::text;

-- 应该包含:
-- quotations_created_by_fkey
-- leads_created_by_fkey
-- suppliers_created_by_fkey
-- products_created_by_fkey
```

### 3. 检查索引

```sql
-- 检查所有 created_by 的索引
SELECT 
  tablename,
  indexname
FROM pg_indexes
WHERE indexname LIKE '%created_by%'
ORDER BY tablename;

-- 应该包含:
-- idx_quotations_created_by
-- idx_leads_created_by
-- idx_suppliers_created_by
-- idx_products_created_by
```

---

## 📊 影响范围

### 重命名的字段（2个）

- `quotations.prepared_by` → `quotations.created_by`
- `leads.owner_id` → `leads.created_by`

### 新增的字段（2个）

- `suppliers.created_by`
- `products.created_by`

### 更新的约束（4个）

- quotations_created_by_fkey
- leads_created_by_fkey
- suppliers_created_by_fkey
- products_created_by_fkey

### 更新的索引（4个）

- idx_quotations_created_by
- idx_leads_created_by
- idx_suppliers_created_by
- idx_products_created_by

---

## 🎯 下一步

### 保持同步

以后每次创建新的 Migration 时，记得：

1. ✅ 创建 Migration 文件 (`supabase/migrations/`)
2. ✅ 应用到数据库 (`supabase db push`)
3. ✅ **更新 migrations-ordered 目录对应的表结构文件** ⭐

### 自动化建议

可以考虑创建一个脚本来：
1. 从数据库导出表结构
2. 自动更新 migrations-ordered 目录
3. 保持文档同步

---

**状态**: ✅ migrations-ordered 目录已与 Migration 66 同步
