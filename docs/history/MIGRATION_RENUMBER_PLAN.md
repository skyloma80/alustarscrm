# 📋 迁移文件重新编号方案

## 🎯 目标
解决迁移文件编号冲突，确保迁移系统正常工作

## ❌ 当前问题
- 有两个 51 号（已部分修复）
- 有两个 60 号（需要修复）
- 编号不连续（52-59跳过了55）

## ✅ 重新编号方案

### 已有的迁移（51之前，保持不变）
```
01-50: 保持不变
```

### 需要重新编号的迁移（51开始）

| 当前文件名 | 新编号 | 新文件名 |
|-----------|--------|----------|
| 51_add_invoice_additional_fields.sql | 51 | ✅ 保持 |
| 52_create_invoices_table_fix.sql | 52 | ✅ 保持 |
| 53_fix_storage_rls.sql | 53 | ✅ 保持 |
| 54_add_category_to_files.sql | 54 | ✅ 保持 |
| 56_add_shipment_config.sql | 55 | 55_add_shipment_config.sql |
| 57_drop_customs_documents.sql | 56 | 56_drop_customs_documents.sql |
| 58_migrate_to_constants.sql | 57 | 57_migrate_to_constants.sql |
| 59_fix_pi_document_type.sql | 58 | 58_fix_pi_document_type.sql |
| 60_add_currency_to_purchase_orders.sql | 59 | 59_add_currency_to_purchase_orders.sql |
| 60_create_purchase_order_payments.sql | 60 | 60_create_purchase_order_payments.sql |
| 61_add_sales_order_id_to_purchase_orders.sql | 61 | ✅ 保持 |

## 🔧 执行命令

```powershell
# 在 d:\AlustarsCRM 目录执行

# 重命名 56 → 55
ren supabase\migrations\56_add_shipment_config.sql 55_add_shipment_config.sql

# 重命名 57 → 56
ren supabase\migrations\57_drop_customs_documents.sql 56_drop_customs_documents.sql

# 重命名 58 → 57
ren supabase\migrations\58_migrate_to_constants.sql 57_migrate_to_constants.sql

# 重命名 59 → 58
ren supabase\migrations\59_fix_pi_document_type.sql 58_fix_pi_document_type.sql

# 重命名 60_add_currency → 59
ren supabase\migrations\60_add_currency_to_purchase_orders.sql 59_add_currency_to_purchase_orders.sql

# 60_create_purchase_order_payments.sql 保持不变 ✅
# 61_add_sales_order_id_to_purchase_orders.sql 保持不变 ✅
```

## 📊 重新编号后的结果

```
01-50: 现有迁移（保持不变）
51: add_invoice_additional_fields
52: create_invoices_table_fix
53: fix_storage_rls
54: add_category_to_files
55: add_shipment_config ⬅️ 新
56: drop_customs_documents ⬅️ 新
57: migrate_to_constants ⬅️ 新
58: fix_pi_document_type ⬅️ 新
59: add_currency_to_purchase_orders ⬅️ 新
60: create_purchase_order_payments ⬅️ 付款管理（目标）
61: add_sales_order_id_to_purchase_orders
```

## 🚀 执行步骤

### 步骤1：重命名文件
```powershell
# 复制上面的命令执行
```

### 步骤2：清理数据库迁移记录
```sql
-- 在 Supabase Studio SQL Editor 执行
-- 删除冲突的迁移记录
DELETE FROM supabase_migrations.schema_migrations 
WHERE version IN (56, 57, 58, 59, 60);
```

### 步骤3：重新执行迁移
```powershell
supabase migration up
```

## ⚠️ 注意事项

1. **数据备份**：重要！执行前确保数据已备份
2. **开发环境**：这些操作仅在本地开发环境执行
3. **生产环境**：生产环境需要更谨慎的迁移策略

## 🎯 验证成功

执行后检查：
```sql
SELECT version, name FROM supabase_migrations.schema_migrations 
WHERE version >= 50 
ORDER BY version;
```

应该看到连续的版本号：50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61
