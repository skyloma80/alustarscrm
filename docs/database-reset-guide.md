# 数据库重置指南

本文档详细说明如何重置 WedoCRM 数据库，适用于开发和测试环境。

## ⚠️ 重要警告

- **生产环境禁止使用**这些重置方法
- 重置会**永久删除所有数据**，请提前备份
- 建议在开发环境或测试环境使用

## 🎯 使用场景

### 何时需要重置数据库？

1. **开发环境初始化**：首次设置开发环境
2. **测试数据污染**：测试数据混乱需要清理
3. **Schema 变更**：数据库结构发生重大变化
4. **种子数据更新**：需要重新导入最新种子数据
5. **Bug 修复后**：修复数据相关 bug 后清理数据

## 📋 方法对比

| 方法 | 适用环境 | 重置程度 | 耗时 | 难度 |
|------|---------|---------|------|------|
| `supabase db reset` | 本地开发 | 完全重置 | 快 | ⭐ 简单 |
| `reset_and_seed.sql` | 云端/本地 | 部分重置 | 中等 | ⭐⭐ 中等 |
| TRUNCATE 命令 | 云端/本地 | 仅数据 | 快 | ⭐ 简单 |
| DROP + Migrations | 云端 | 完全重置 | 慢 | ⭐⭐⭐ 复杂 |

## 🔧 方法一：本地开发环境（推荐）

### 使用 Supabase CLI

最简单、最安全的方法：

```bash
# 1. 完全重置数据库（包括所有 migrations）
supabase db reset

# 2. 验证重置成功
supabase db diff

# 3. 导入种子数据
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/seeds/config_data.sql
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/seeds/suppliers_data.sql
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/seeds/customers_data.sql
```

### 优点
- ✅ 一键重置，简单快速
- ✅ 自动重新运行所有 migrations
- ✅ 不会遗漏任何表结构变更
- ✅ 安全，不会影响其他环境

### 缺点
- ❌ 仅适用于本地开发环境
- ❌ 需要安装 Supabase CLI

## 🌐 方法二：使用重置脚本（云端可用）

### 步骤

1. **执行重置脚本**
   
   在 Supabase Dashboard 的 SQL Editor 中执行：
   ```sql
   -- 文件：supabase/reset_and_seed.sql
   -- 这个脚本会：
   -- 1. TRUNCATE 所有种子数据表
   -- 2. 重新导入配置数据
   ```

2. **导入供应商数据**
   
   执行 `supabase/seeds/suppliers_data.sql`

3. **导入客户数据**
   
   执行 `supabase/seeds/customers_data.sql`

### 优点
- ✅ 云端和本地都可用
- ✅ 保留表结构
- ✅ 脚本化，可重复执行
- ✅ 包含配置数据导入

### 缺点
- ❌ 需要手动执行多个步骤
- ❌ 不会更新表结构

## ⚡ 方法三：快速清空数据

### 仅删除种子数据

适合只想清空数据，不想重新导入的场景：

```sql
-- 按依赖顺序删除
TRUNCATE TABLE supplier_contacts CASCADE;
TRUNCATE TABLE customer_contacts CASCADE;
TRUNCATE TABLE suppliers CASCADE;
TRUNCATE TABLE customers CASCADE;
```

### 删除配置数据

```sql
TRUNCATE TABLE ports CASCADE;
TRUNCATE TABLE incoterms CASCADE;
TRUNCATE TABLE shipping_methods CASCADE;
TRUNCATE TABLE payment_terms CASCADE;
TRUNCATE TABLE units_of_measurement CASCADE;
TRUNCATE TABLE container_types CASCADE;
TRUNCATE TABLE certifications CASCADE;
```

### 删除所有业务数据（危险！）

```sql
-- ⚠️ 警告：会删除所有业务数据！
TRUNCATE TABLE 
  workflow_actions,
  workflow_node_instances,
  workflow_instances,
  workflow_definitions,
  notifications,
  approvals,
  approval_flows,
  purchase_order_items,
  purchase_orders,
  payments,
  invoices,
  samples,
  order_items,
  orders,
  quotation_items,
  quotations,
  projects,
  products,
  product_categories,
  supplier_contacts,
  supplier_bank_accounts,
  suppliers,
  customer_contacts,
  customers,
  leads
CASCADE;
```

### 优点
- ✅ 非常快速
- ✅ 保留表结构
- ✅ 可选择性删除

### 缺点
- ❌ 需要了解表依赖关系
- ❌ 容易遗漏表

## 🔥 方法四：完全重建（云端）

### 仅在以下情况使用
- 数据库结构损坏
- 需要完全重新开始
- 表结构发生重大变更

### 步骤

1. **备份重要数据**（如果有）

2. **删除所有表**
   
   在 SQL Editor 中执行：
   ```sql
   -- 按依赖顺序删除所有表
   DROP SCHEMA public CASCADE;
   CREATE SCHEMA public;
   GRANT ALL ON SCHEMA public TO postgres;
   GRANT ALL ON SCHEMA public TO public;
   ```

3. **重新运行所有 Migrations**
   
   在 SQL Editor 中按顺序执行：
   ```
   001_initial_schema_complete.sql
   002_initial_schema_part2.sql
   003_add_config_tables_rls.sql
   ...
   （所有 migration 文件）
   ```

4. **导入种子数据**
   
   执行所有 seeds 文件

### 优点
- ✅ 完全干净的开始
- ✅ 解决结构问题

### 缺点
- ❌ 非常耗时
- ❌ 容易出错
- ❌ 需要手动执行多个文件

## 📝 重置后检查清单

完成重置后，请验证：

### 1. 表结构检查
```sql
-- 检查主要表是否存在
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
```

### 2. 配置数据检查
```sql
SELECT COUNT(*) FROM ports;          -- 应该有 12 条
SELECT COUNT(*) FROM incoterms;      -- 应该有 11 条
SELECT COUNT(*) FROM shipping_methods; -- 应该有 9 条
SELECT COUNT(*) FROM payment_terms;  -- 应该有 11 条
SELECT COUNT(*) FROM units_of_measurement; -- 应该有 18 条
```

### 3. 种子数据检查
```sql
SELECT COUNT(*) FROM suppliers;      -- 应该有 10 家
SELECT COUNT(*) FROM supplier_contacts; -- 应该有 17 个
SELECT COUNT(*) FROM customers;      -- 应该有 10 个
SELECT COUNT(*) FROM customer_contacts; -- 应该有 18 个
```

### 4. RLS 策略检查
```sql
-- 检查 RLS 是否启用
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public'
AND rowsecurity = false;
-- 应该返回空结果或仅系统表
```

### 5. 功能测试
- [ ] 访问 `/suppliers` 页面，应显示 10 家供应商
- [ ] 访问 `/customers` 页面，应显示 10 个客户
- [ ] 访问 `/suppliers/sup-001`，应显示详情
- [ ] 访问 `/customers/cus-001`，应显示详情
- [ ] 测试创建新供应商
- [ ] 测试创建新客户

## 🔒 安全提示

### 开发环境
- ✅ 可以随意重置
- ✅ 建议定期重置保持干净

### 测试环境
- ⚠️ 重置前通知团队
- ⚠️ 确保没有正在进行的测试

### 生产环境
- ❌ **绝对不要**使用这些重置方法
- ❌ **绝对不要**执行 TRUNCATE 或 DROP
- ✅ 使用正式的备份恢复流程

## 🆘 故障排除

### 问题 1：`supabase db reset` 失败

**原因**：Supabase CLI 未正确安装或未启动本地服务

**解决**：
```bash
# 检查 Supabase 状态
supabase status

# 如果未启动，先启动
supabase start

# 然后再重置
supabase db reset
```

### 问题 2：TRUNCATE 报错 "permission denied"

**原因**：当前用户权限不足

**解决**：
```sql
-- 使用 postgres 超级用户执行
-- 或在 Supabase Dashboard 中执行（自动使用正确权限）
```

### 问题 3：种子数据导入失败

**原因**：可能是表不存在或外键约束问题

**解决**：
```sql
-- 1. 检查表是否存在
SELECT * FROM suppliers LIMIT 1;

-- 2. 检查外键约束
SELECT * FROM auth.users LIMIT 1;  -- 客户数据需要 user

-- 3. 如果没有用户，先创建测试用户
```

### 问题 4：重置后页面显示空白

**原因**：种子数据未正确导入

**解决**：
```bash
# 重新导入种子数据
psql -f supabase/seeds/config_data.sql
psql -f supabase/seeds/suppliers_data.sql
psql -f supabase/seeds/customers_data.sql
```

### 问题 5：Migration 重复键错误

**错误信息**：
```
ERROR: duplicate key value violates unique constraint "schema_migrations_pkey"
Key (version)=(003) already exists.
```

**原因**：`schema_migrations` 表中已存在该 migration 记录，但数据库实际未完全重置

**解决方案 A（推荐）**：
```sql
-- 清空 migration 记录
TRUNCATE TABLE supabase_migrations.schema_migrations CASCADE;
-- 然后重新运行所有 migrations
```

**解决方案 B**：
```bash
# 使用 CLI 完全重置
supabase db reset --force
```

**解决方案 C**：
```sql
-- 执行完整重置脚本
-- 文件：supabase/complete_reset.sql
-- 会清空数据和 migration 记录
```

**解决方案 D**：
```sql
-- 仅删除冲突的记录
DELETE FROM supabase_migrations.schema_migrations 
WHERE version = '003';  -- 替换为报错的版本号
```

## 📚 相关文档

- [种子数据说明](../supabase/seeds/README.md)
- [Migration 指南](./migrations-guide.md)
- [数据库设计文档](./database-design.md)

## 🎓 最佳实践

1. **定期重置**：每周至少重置一次开发环境
2. **版本控制**：所有 migration 和 seed 文件纳入版本控制
3. **文档更新**：修改数据库结构后及时更新文档
4. **自动化**：考虑将重置流程脚本化
5. **备份习惯**：重要数据务必备份

## 📞 获取帮助

遇到问题？

1. 检查 Supabase Dashboard 的日志
2. 查看 PostgreSQL 错误信息
3. 参考官方文档：https://supabase.com/docs
4. 查看项目 README 和其他文档
