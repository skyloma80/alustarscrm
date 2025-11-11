# 数据库重置脚本使用指南

本目录包含多个数据库重置脚本，请根据具体情况选择合适的脚本。

## 📋 脚本对比

| 脚本名称 | 用途 | 影响范围 | 适用场景 |
|---------|------|---------|---------|
| `fix_migration_error.sql` | 修复 migration 错误 | 仅 schema_migrations | 遇到重复键错误 |
| `reset_and_seed.sql` | 快速重置数据 | 业务数据 + 配置 | 重新导入种子数据 |
| `complete_reset.sql` | 完全重置 | 所有数据 + migrations | 彻底重新开始 |

## 🔧 脚本详解

### 1. fix_migration_error.sql

**用途**：修复 schema_migrations 重复键错误

**使用场景**：
- 遇到错误：`duplicate key value violates unique constraint "schema_migrations_pkey"`
- Migration 执行失败，需要重新运行

**执行步骤**：
```sql
-- 1. 在 SQL Editor 中执行
\i supabase/fix_migration_error.sql

-- 2. 重新运行 migrations
-- 方式 A：通过 Supabase Dashboard 重新执行 migrations
-- 方式 B：使用 CLI
supabase db reset
```

**影响**：
- ✅ 清空 migration 记录
- ❌ 不删除数据
- ❌ 不影响表结构

---

### 2. reset_and_seed.sql

**用途**：快速重置并重新导入配置数据

**使用场景**：
- 需要清空测试数据
- 更新种子数据
- 配置数据需要重置

**执行步骤**：
```sql
-- 1. 执行重置脚本
\i supabase/reset_and_seed.sql

-- 2. 导入供应商数据
\i supabase/seeds/suppliers_data.sql

-- 3. 导入客户数据
\i supabase/seeds/customers_data.sql
```

**影响**：
- ✅ 清空种子数据（suppliers, customers, contacts）
- ✅ 清空配置数据（ports, incoterms, etc.）
- ✅ 重新导入配置数据
- ❌ 保留表结构
- ❌ 不影响 migrations

**注意**：
- 不会清理 migration 记录
- 如果遇到 migration 错误，请使用 `complete_reset.sql`

---

### 3. complete_reset.sql

**用途**：完全重置数据库（包括 migration 记录）

**使用场景**：
- 数据库状态混乱
- 需要彻底重新开始
- 表结构需要重建
- 遇到无法解决的 migration 错误

**执行步骤**：
```sql
-- 1. 执行完全重置
\i supabase/complete_reset.sql

-- 2. 重新运行所有 migrations
-- 在 Supabase Dashboard 中依次执行所有 migration 文件
-- 或使用 CLI
supabase db reset

-- 3. 导入种子数据
\i supabase/seeds/config_data.sql
\i supabase/seeds/suppliers_data.sql
\i supabase/seeds/customers_data.sql
```

**影响**：
- ✅ 清空所有业务数据
- ✅ 清空所有配置数据
- ✅ 清空 migration 记录
- ❌ 保留表结构（不删除表）

**⚠️ 警告**：
- 这是最彻底的重置方式
- 会删除所有数据
- 需要重新运行所有 migrations
- 仅用于开发环境

---

## 🚀 推荐使用流程

### 场景 A：日常开发，清空测试数据

```bash
# 方式 1：使用 CLI（推荐）
supabase db reset

# 方式 2：手动执行
# 1. 执行 reset_and_seed.sql
# 2. 导入 suppliers_data.sql
# 3. 导入 customers_data.sql
```

### 场景 B：遇到 Migration 重复键错误

```sql
-- 1. 执行修复脚本
\i supabase/fix_migration_error.sql

-- 2. 重新运行出错的 migration
-- 或使用 supabase db reset
```

### 场景 C：数据库状态混乱，需要彻底重置

```sql
-- 1. 完全重置
\i supabase/complete_reset.sql

-- 2. 重新运行所有 migrations
supabase db reset
-- 或在 Dashboard 中手动执行

-- 3. 导入种子数据
\i supabase/seeds/config_data.sql
\i supabase/seeds/suppliers_data.sql
\i supabase/seeds/customers_data.sql
```

### 场景 D：更新种子数据

```sql
-- 1. 清空现有数据
TRUNCATE TABLE supplier_contacts CASCADE;
TRUNCATE TABLE customer_contacts CASCADE;
TRUNCATE TABLE suppliers CASCADE;
TRUNCATE TABLE customers CASCADE;

-- 2. 重新导入
\i supabase/seeds/suppliers_data.sql
\i supabase/seeds/customers_data.sql
```

---

## ❓ 常见问题

### Q1: 执行脚本后仍然报错怎么办？

**A**: 
1. 检查是否使用了正确的脚本
2. 查看 PostgreSQL 错误日志
3. 尝试使用 `complete_reset.sql`
4. 最后手段：使用 `supabase db reset --force`

### Q2: 如何判断 migrations 是否需要重新运行？

**A**:
```sql
-- 查看已执行的 migrations
SELECT * FROM supabase_migrations.schema_migrations 
ORDER BY version;

-- 对比 supabase/migrations/ 目录中的文件
-- 缺失的版本需要重新运行
```

### Q3: 本地和云端数据库如何同步？

**A**:
```bash
# 本地环境
supabase db reset

# 云端环境
# 1. 导出本地 schema
supabase db dump > local_schema.sql

# 2. 在云端执行
# (需要手动在 Dashboard 中执行)
```

### Q4: 重置后如何验证？

**A**:
```sql
-- 1. 检查配置数据
SELECT COUNT(*) FROM ports;          -- 应该有 12
SELECT COUNT(*) FROM incoterms;      -- 应该有 11

-- 2. 检查种子数据
SELECT COUNT(*) FROM suppliers;      -- 应该有 10
SELECT COUNT(*) FROM customers;      -- 应该有 10

-- 3. 检查 migrations
SELECT COUNT(*) FROM supabase_migrations.schema_migrations;
-- 应该等于 migrations 目录中的文件数
```

---

## 🔒 安全提示

### ✅ 开发环境
- 可以随意使用任何重置脚本
- 建议定期重置保持环境干净

### ⚠️ 测试环境
- 重置前通知团队成员
- 确保没有正在进行的测试
- 建议在非工作时间进行

### ❌ 生产环境
- **绝对不要**使用这些重置脚本
- **绝对不要**执行 TRUNCATE 命令
- 使用正式的备份恢复流程

---

## 📞 获取帮助

如遇问题：
1. 查看 [数据库重置指南](../docs/database-reset-guide.md)
2. 查看 [种子数据说明](./seeds/README.md)
3. 检查 Supabase Dashboard 日志
4. 查看项目其他文档

---

## 📝 最佳实践

1. **优先使用 CLI**：`supabase db reset` 最简单可靠
2. **脚本执行前备份**：重要数据务必备份
3. **逐步尝试**：从最小影响的脚本开始
4. **验证结果**：重置后检查数据完整性
5. **记录问题**：遇到问题记录日志，方便排查

---

**最后更新**：2024-11-11
