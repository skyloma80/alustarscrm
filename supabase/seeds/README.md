# 种子数据说明

本目录包含系统的初始种子数据，用于快速启动和测试。

## 📁 文件列表

本目录包含三个核心种子数据文件：

### 1. `config_data.sql` - 配置数据 ⚙️
基础配置数据，包括：
- **港口信息** (Ports) - 12 个主要国际港口
- **贸易术语** (Incoterms) - 11 种 Incoterms 2020
- **运输方式** (Shipping Methods) - 9 种运输方式
- **付款方式** (Payment Terms) - 11 种付款条款
- **计量单位** (Units of Measurement) - 18 种常用单位

### 2. `suppliers_data.sql` - 供应商数据 🏭
包含 **10 家供应商** 及其 **17 个联系人**：
- 🇨🇳 中国供应商：7 家（制造商、贸易公司、批发商、代理）
- 🇻🇳 越南供应商：1 家（制造商）
- 🇹🇼 台湾供应商：1 家（制造商）
- 🇭🇰 香港供应商：1 家（物流服务商）

**供应商类型分布**：
- Manufacturer（制造商）：6 家
- Trading Company（贸易公司）：1 家
- Wholesaler（批发商）：1 家
- Agent（代理）：1 家
- Service Provider（服务提供商）：1 家

### 3. `customers_data.sql` - 客户数据 👥
包含 **10 个客户** 及其 **18 个联系人**：
- 🇺🇸 美国客户：1 家（大型零售链）
- 🇩🇪 德国客户：1 家（进口商）
- 🇬🇧 英国客户：1 家（电商）
- 🇯🇵 日本客户：1 家（贸易公司）
- 🇦🇺 澳大利亚客户：1 家（分销商）
- 🇨🇦 加拿大客户：1 家（批发商）
- 🇸🇬 新加坡客户：1 家（零售商）
- 🇦🇪 阿联酋客户：1 家（进出口商）
- 🇰🇷 韩国客户：1 家（百货商店）
- 🇲🇽 墨西哥客户：1 家（潜在客户）

**客户类型分布**：
- Key Account（重点客户）：3 家
- Customer（客户）：6 家
- Prospect（潜在客户）：1 家

## 🔄 数据库重置（推荐先做）

### 本地开发环境
```bash
# 完全重置数据库（重新运行所有 migrations）
supabase db reset
```

### 云端或手动重置
在 SQL Editor 中执行：
```bash
# 执行重置脚本（会清空种子数据和配置数据）
supabase/reset_and_seed.sql
```

或使用快速删除命令：
```sql
TRUNCATE TABLE supplier_contacts CASCADE;
TRUNCATE TABLE customer_contacts CASCADE;
TRUNCATE TABLE suppliers CASCADE;
TRUNCATE TABLE customers CASCADE;
TRUNCATE TABLE ports CASCADE;
TRUNCATE TABLE incoterms CASCADE;
TRUNCATE TABLE shipping_methods CASCADE;
TRUNCATE TABLE payment_terms CASCADE;
TRUNCATE TABLE units_of_measurement CASCADE;
```

## 🚀 使用方法

### 方法一：使用批处理脚本（推荐）⭐

```cmd
# 进入 seeds 目录
cd supabase\seeds

# 运行导入脚本
import_seeds.bat

# 或快速导入（无提示）
quick_import.bat
```

### 方法二：通过 Supabase Dashboard

1. 登录 Supabase Dashboard
2. 进入项目的 SQL Editor
3. 按顺序执行以下 SQL 文件：
   ```
   1. config_data.sql
   2. suppliers_data.sql
   3. customers_data.sql
   ```

### 方法三：通过命令行

```cmd
# Windows
cd supabase\seeds
psql -h localhost -p 54322 -U postgres -d postgres -f config_data.sql
psql -h localhost -p 54322 -U postgres -d postgres -f suppliers_data.sql
psql -h localhost -p 54322 -U postgres -d postgres -f customers_data.sql
```

```bash
# Linux/Mac
cd supabase/seeds
for file in config_data.sql suppliers_data.sql customers_data.sql; do
  psql -h localhost -p 54322 -U postgres -d postgres -f $file
done
```

## 📊 数据特点

### 供应商数据特点
- ✅ 涵盖不同地区和类型
- ✅ 包含完整联系人信息
- ✅ 每个供应商至少有 1 个主要联系人
- ✅ 评分从 3-5 星不等
- ✅ 包含标签（Tags）用于分类
- ✅ 真实的公司结构和部门

### 客户数据特点
- ✅ 覆盖全球主要市场
- ✅ 不同行业和规模
- ✅ 完整的信用额度和付款条款
- ✅ 每个客户至少有 1 个主要联系人
- ✅ 包含客户来源（Source）信息
- ✅ 从潜在客户到重点客户的完整生命周期

### 联系人数据特点
- ✅ 包含职位、部门信息
- ✅ 完整的联系方式（邮箱、电话、微信、WhatsApp）
- ✅ 明确标记主要联系人（is_primary）
- ✅ 符合新的数据库设计（无冗余字段）

## 🔐 权限说明

### 需要的权限
- 插入数据需要 `INSERT` 权限
- 种子数据使用 `ON CONFLICT DO NOTHING` 避免重复

### RLS（行级安全）
- 所有表已启用 RLS
- 需要确保 RLS 策略允许插入
- 建议在管理员账户下执行

## ⚠️ 注意事项

1. **执行顺序很重要**
   - 先执行 `config_data.sql`（基础配置）
   - 再执行 `suppliers_data.sql` 和 `customers_data.sql`
   - 因为存在外键依赖

2. **客户数据的 owner_id 和 created_by**
   - 使用 `(SELECT id FROM auth.users LIMIT 1)` 获取第一个用户
   - 如果没有用户，需要先创建用户账户

3. **ID 冲突处理**
   - 所有插入语句都使用 `ON CONFLICT DO NOTHING`
   - 如果 ID 已存在，将跳过该记录
   - 可以安全地多次执行

4. **联系人唯一性**
   - supplier_contacts: `ON CONFLICT (supplier_id, email)`
   - customer_contacts: `ON CONFLICT (customer_id, email)`
   - 同一实体的同一邮箱只能出现一次

## 🧪 测试建议

执行种子数据后，可以测试：

### 供应商列表页
```
访问: /suppliers
期望: 显示 10 家供应商
```

### 客户列表页
```
访问: /customers
期望: 显示 10 个客户
```

### 供应商详情页
```
访问: /suppliers/sup-001
期望: 显示"东莞精密制造有限公司"的完整信息和联系人
```

### 客户详情页
```
访问: /customers/cus-001
期望: 显示"American Retail Solutions Inc."的完整信息和联系人
```

### 主要联系人显示
```
每个供应商/客户应该有：
- 1 个主要联系人（蓝色边框突出显示）
- 0-2 个其他联系人
```

## 🔄 数据更新

如果需要更新种子数据：

### 方法一：完全重置（推荐）

1. **删除现有数据**（谨慎操作！）
   ```sql
   -- 删除联系人（先删除子表，因为有外键约束）
   DELETE FROM supplier_contacts WHERE supplier_id LIKE 'sup-%';
   DELETE FROM customer_contacts WHERE customer_id LIKE 'cus-%';
   
   -- 删除主表
   DELETE FROM suppliers WHERE id LIKE 'sup-%';
   DELETE FROM customers WHERE id LIKE 'cus-%';
   ```

2. **重新执行种子数据**
   ```bash
   psql -f seeds/suppliers_data.sql
   psql -f seeds/customers_data.sql
   ```

### 方法二：部分更新

如果只想更新联系人：
```sql
-- 删除特定供应商的联系人
DELETE FROM supplier_contacts WHERE supplier_id = 'sup-001';

-- 然后手动插入新联系人
INSERT INTO supplier_contacts (...) VALUES (...);
```

⚠️ **注意**：由于联系人表没有唯一约束，不能直接重复执行种子数据，否则会创建重复记录

## 📝 自定义种子数据

如果需要添加自己的种子数据：

1. 复制现有文件作为模板
2. 修改 ID（使用不同的前缀，如 `sup-custom-001`）
3. 更新公司信息和联系人
4. 执行新的 SQL 文件

## 🐛 常见问题

### Q: 执行失败，提示权限错误
A: 确保使用管理员账户执行，或检查 RLS 策略

### Q: 联系人没有显示
A: 检查 `is_primary` 字段，确保至少有一个联系人标记为主要

### Q: 客户数据插入失败
A: 确保已有用户账户，或先创建测试用户

### Q: 数据重复
A: 
- Suppliers 使用 `ON CONFLICT (id)` - 安全可重复执行
- Customers 使用 `ON CONFLICT (id)` - 安全可重复执行  
- Contacts **不使用** ON CONFLICT - 重复执行会创建重复记录，请先清理

### Q: ON CONFLICT 错误
A: 如果遇到 "no unique or exclusion constraint matching" 错误：
- 确保表已创建所有必要的约束
- 联系人表没有唯一约束，不能重复执行（需先删除）

### Q: Migration 重复键错误
A: 错误信息：`duplicate key value violates unique constraint "schema_migrations_pkey"`

**快速解决**：
```sql
-- 执行修复脚本
\i supabase/fix_migration_error.sql
```

或查看：[完整解决方案](../RESET_SCRIPTS_GUIDE.md)

## 📞 支持

如有问题，请查看：
- 数据库迁移文件：`supabase/migrations/`
- 主要联系人重构文档：`docs/primary-contact-redesign.md`
- 表单优化文档：`docs/form-enhancements-quick-reference.md`
