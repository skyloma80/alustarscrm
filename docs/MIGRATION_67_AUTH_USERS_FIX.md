# Migration 67 外键引用修复

**问题**: Migration 文件引用 `users(id)`，应该引用 `auth.users(id)`  
**日期**: 2025-12-08

---

## ❌ 问题描述

执行 Migration 67 时报错：

```
ERROR: relation "users" does not exist (SQLSTATE 42P01)
At statement: 3
ALTER TABLE quotations ADD CONSTRAINT quotations_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES users(id)
```

**原因**: Supabase 中用户表在 `auth` schema 中，不在 `public` schema。

---

## ✅ 修复方案

将所有外键引用从 `users(id)` 改为 `auth.users(id)`

### 修复的表（4个）

| 表名 | 外键约束 | 修复前 | 修复后 |
|------|----------|--------|--------|
| **quotations** | quotations_created_by_fkey | `REFERENCES users(id)` | `REFERENCES auth.users(id)` ✅ |
| **leads** | leads_created_by_fkey | `REFERENCES users(id)` | `REFERENCES auth.users(id)` ✅ |
| **suppliers** | suppliers_created_by_fkey | `REFERENCES users(id)` | `REFERENCES auth.users(id)` ✅ |
| **products** | products_created_by_fkey | `REFERENCES users(id)` | `REFERENCES auth.users(id)` ✅ |

---

## 📝 修复内容

### 1. quotations 表

```sql
-- ❌ 修复前
ALTER TABLE quotations ADD CONSTRAINT quotations_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users(id);

-- ✅ 修复后
ALTER TABLE quotations ADD CONSTRAINT quotations_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);
```

### 2. leads 表

```sql
-- ❌ 修复前
ALTER TABLE leads ADD CONSTRAINT leads_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users(id);

-- ✅ 修复后
ALTER TABLE leads ADD CONSTRAINT leads_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);
```

### 3. suppliers 表

```sql
-- ❌ 修复前
ALTER TABLE suppliers 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);

-- ✅ 修复后
ALTER TABLE suppliers 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
```

### 4. products 表

```sql
-- ❌ 修复前
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);

-- ✅ 修复后
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
```

---

## 🔍 Supabase Schema 说明

### auth.users 表

Supabase 的用户表位于 `auth` schema：

```sql
auth.users
  - id (uuid, primary key)
  - email
  - created_at
  - ...
```

### 引用方式

**正确**:
```sql
REFERENCES auth.users(id)
```

**错误**:
```sql
REFERENCES users(id)  -- ❌ 错误！users 表不在 public schema
```

---

## 📋 验证步骤

### 1. 检查 Migration 文件

```bash
cat supabase/migrations/67_add_created_by_to_core_tables.sql | grep "REFERENCES"
```

应该看到：
```
REFERENCES auth.users(id)  # 4 处
```

### 2. 应用 Migration

```bash
supabase db push
```

### 3. 验证外键约束

```sql
SELECT 
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_schema AS foreign_table_schema,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.constraint_name LIKE '%created_by_fkey'
ORDER BY tc.table_name;
```

应该返回：
```
quotations_created_by_fkey  | quotations | created_by | auth | users | id
leads_created_by_fkey       | leads      | created_by | auth | users | id
suppliers_created_by_fkey   | suppliers  | created_by | auth | users | id
products_created_by_fkey    | products   | created_by | auth | users | id
```

---

## ⚠️ migrations-ordered 目录说明

**重要**: `docs/database/migrations-ordered/` 目录中的 SQL 文件也引用了 `users(id)`，但这个目录只是文档，不会被执行。

这些文件可能是：
- 从数据库导出的（不含 schema 前缀）
- 用于文档参考
- 不影响实际 Migration

**真正执行的 Migration 文件**: `supabase/migrations/67_add_created_by_to_core_tables.sql` ✅

---

## 🎯 后续工作

### 立即执行

1. ✅ Migration 文件已修复
2. ⏳ 应用 Migration: `supabase db push`
3. ⏳ 验证外键约束创建成功
4. ⏳ 更新代码中的 `prepared_by` 和 `owner_id`

### 文档同步（可选）

如果需要更新 `migrations-ordered` 目录（仅文档用途）：
- 可以保持 `REFERENCES users(id)` 不变（因为只是文档）
- 或者也改为 `auth.users(id)` 保持一致

---

## 📊 影响范围

| 项目 | 状态 |
|------|------|
| Migration 67 文件 | ✅ 已修复 |
| 外键约束语法 | ✅ 已修复 |
| 字段重命名逻辑 | ✅ 无影响 |
| 索引创建 | ✅ 无影响 |
| 代码更新需求 | ⏳ 仍需执行 |

---

## ✅ 完成标志

- [x] 修复 quotations 表外键引用
- [x] 修复 leads 表外键引用
- [x] 修复 suppliers 表外键引用
- [x] 修复 products 表外键引用
- [ ] 应用 Migration 到数据库
- [ ] 验证外键约束
- [ ] 更新应用代码

---

**状态**: ✅ Migration 文件已修复，可以执行 `supabase db push`
