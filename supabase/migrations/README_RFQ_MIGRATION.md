# RFQ系统迁移指南

## 📋 迁移概述

本迁移将删除旧的RFQ表结构，统一使用新的RFQ系统。

### 旧系统（将被删除）
- `rfq_records` - RFQ主表
- `rfq_supplier_records` - RFQ供应商记录表

### 新系统（统一使用）
- `rfqs` - RFQ主表
- `rfq_items` - RFQ产品明细表
- `rfq_quotations` - 供应商报价表
- `rfq_quotation_items` - 报价明细表
- `rfq_product_selections` - 产品供应商选择表（已修复）

## ⚠️ 重要提醒

**此迁移将删除旧表的所有数据！**

在执行迁移前，请确保：
1. ✅ 已备份数据库
2. ✅ 旧的RFQ数据已迁移或不再需要
3. ✅ 已停止所有使用旧表的服务

## 🚀 执行步骤

### 方法一：使用批处理脚本（推荐）

```bash
cd scripts
./migrate-to-new-rfq-system.bat
```

### 方法二：手动执行SQL文件

```bash
# 1. 修复 rfq_product_selections 表
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/migrations/24_fix_rfq_product_selections.sql

# 2. 删除旧表并统一使用新表
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/migrations/25_remove_old_rfq_tables.sql
```

## 📝 迁移内容详解

### 迁移文件 24: 修复 rfq_product_selections

**修改内容：**
1. 添加 `rfq_item_id` 字段（支持新RFQ系统）
2. 修改 `product_id` 为可空（允许手动输入产品）
3. 修改 `rfq_id` 外键为引用 `rfqs` 表
4. 更新唯一约束（支持 `rfq_item_id` 或 `product_id`）
5. 创建视图 `v_rfq_product_selections`

**SQL文件：** `24_fix_rfq_product_selections.sql`

### 迁移文件 25: 删除旧表

**删除内容：**
1. 删除旧表的外键依赖
2. 删除旧的触发器和函数
3. 删除 `rfq_supplier_records` 表
4. 删除 `rfq_records` 表

**更新内容：**
1. 重命名 `rfq_quotations.rfq_new_id` 为 `rfq_id`
2. 添加正确的外键约束
3. 重建触发器 `sync_cost_from_rfq_selection`
4. 重建业务函数（使用新表）
5. 更新RLS安全策略

**SQL文件：** `25_remove_old_rfq_tables.sql`

## 🔧 受影响的API端点

以下API已更新为使用新表：

### 已修复
- ✅ `/api/rfqs/[id]/analyze-quotations` - AI分析
- ✅ `/api/rfqs/[id]/save-selections` - 保存选择

### 需要手动检查
以下API可能仍在使用旧表，需要更新：
- ⚠️ `/api/rfqs/[id]/route.ts`
- ⚠️ `/api/rfqs/route.ts`
- ⚠️ `/api/rfqs/[id]/quotations/route.ts`
- ⚠️ `/api/rfqs/[id]/generate-purchase-orders/route.ts`
- ⚠️ `/api/rfqs/[id]/generate-procurement-plan/route.ts`

**搜索并替换：**
```typescript
// 旧代码
.from('rfq_records')
.from('rfq_supplier_records')

// 新代码
.from('rfqs')
// rfq_supplier_records 功能已由 rfq_quotations 表替代
```

## 📊 新的数据库架构

### rfqs（RFQ主表）
```sql
id, rfq_number, project_id, customer_id, status, 
currency, incoterm, notes, ai_analysis, created_at, updated_at
```

### rfq_items（RFQ产品明细）
```sql
id, rfq_id, product_id, product_name, description,
sku, part_number, quantity, unit, target_price, 
required_specs, sort_order, remarks
```

### rfq_quotations（供应商报价）
```sql
id, rfq_id, supplier_id, quotation_number, 
total_amount, currency, payment_terms, incoterm,
lead_time_days, validity_days, status, notes
```

### rfq_product_selections（产品选择）
```sql
id, rfq_id, rfq_item_id, product_id,
selected_quotation_id, selected_quotation_item_id,
selected_supplier_id, unit_price, currency,
selection_reason, selection_notes, selected_by
```

## 🎯 迁移后验证

执行迁移后，请验证以下功能：

### 1. RFQ创建和管理
- [ ] 创建新RFQ
- [ ] 添加产品明细
- [ ] 发送给供应商

### 2. 供应商报价
- [ ] 供应商提交报价
- [ ] 查看报价对比

### 3. AI智能分析
- [ ] 执行AI分析
- [ ] 查看推荐结果
- [ ] 应用AI推荐

### 4. 产品选择保存
- [ ] 保存混合采购方案
- [ ] 验证成本同步到项目产品

### 5. 数据完整性
```sql
-- 检查外键约束
SELECT * FROM information_schema.table_constraints 
WHERE table_name IN ('rfq_product_selections', 'rfq_quotations');

-- 检查视图
SELECT * FROM v_rfq_product_selections LIMIT 5;

-- 检查函数
SELECT has_quotations('test-rfq-id');
```

## 🔄 回滚计划

如果迁移出现问题，可以：

1. **从备份恢复**（推荐）
   ```bash
   pg_restore -h localhost -p 54322 -U postgres -d postgres backup.dump
   ```

2. **重新创建旧表**（不推荐）
   - 需要手动执行旧的迁移文件
   - 数据可能丢失

## 📞 问题排查

### 外键约束错误
```
ERROR: insert or update on table "rfq_product_selections" violates foreign key constraint
```

**解决方案：** 确保引用的 `rfq_id` 存在于 `rfqs` 表中

### 产品ID为空错误
```
ERROR: null value in column "product_id" violates not-null constraint
```

**解决方案：** 
- 迁移24已将 `product_id` 改为可空
- 确保传递 `rfq_item_id`

### 触发器错误
```
ERROR: relation "rfq_records" does not exist
```

**解决方案：** 迁移25已更新所有触发器使用新表

## ✅ 迁移完成检查清单

- [ ] 迁移24执行成功
- [ ] 迁移25执行成功
- [ ] 旧表已删除
- [ ] 新表外键正确
- [ ] 触发器正常工作
- [ ] API端点已更新
- [ ] 前端功能正常
- [ ] 数据完整性验证通过

---

**迁移日期：** 2024-11-19  
**版本：** v2.0  
**负责人：** Development Team
