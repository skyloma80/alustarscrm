# RFQ Items 数据迁移指南

## 📋 问题说明

旧的 RFQ 数据只保存在 `rfqs.items` JSONB 字段中，没有对应的 `rfq_items` 表记录，导致 SKU 和 Part Number 无法正确显示。

## 🎯 解决方案

### 方案 1: 在 Supabase SQL Editor 中执行（推荐）

1. **登录 Supabase Dashboard**
   - 访问: https://supabase.com/dashboard
   - 选择你的项目

2. **打开 SQL Editor**
   - 左侧菜单 → SQL Editor
   - 点击 "New query"

3. **复制并执行迁移 SQL**
   - 打开文件: `supabase/migrations/36_migrate_existing_rfq_items.sql`
   - 复制全部内容
   - 粘贴到 SQL Editor
   - 点击 "Run" 按钮

4. **查看执行结果**
   - 查看输出日志，确认迁移成功
   - 应该看到类似信息：
     ```
     已迁移RFQ xxx 的 N 个产品项
     === 迁移统计 ===
     有items数据的RFQ数量: X
     items总数: Y
     已迁移的rfq_items记录数: Z
     ✅ 迁移成功！
     ```

### 方案 2: 使用 Node.js 脚本执行

```bash
# 确保已安装依赖
npm install

# 执行迁移脚本
node scripts/migrate-rfq-items.js
```

## ✅ 验证迁移结果

### 1. 在 Supabase 中验证

```sql
-- 查看迁移的记录数
SELECT COUNT(*) FROM rfq_items;

-- 查看某个RFQ的items
SELECT * FROM rfq_items WHERE rfq_id = 'fb78ba48-497c-4ce2-b737-a45b3322c519';

-- 对比JSONB和关系表数据
SELECT 
    r.rfq_number,
    jsonb_array_length(r.items) as jsonb_items_count,
    COUNT(ri.id) as table_items_count
FROM rfqs r
LEFT JOIN rfq_items ri ON ri.rfq_id = r.id
WHERE r.items IS NOT NULL
GROUP BY r.id, r.rfq_number;
```

### 2. 在前端验证

1. 刷新浏览器页面
2. 访问 RFQ 详情页面
3. 检查 "Requested Items" 表格
4. 应该能看到 SKU 和 Part Number 列正确显示数据

## 📊 迁移内容

迁移脚本会将以下数据从 `rfqs.items` JSONB 字段迁移到 `rfq_items` 表：

- ✅ product_id
- ✅ product_name
- ✅ product_name_cn
- ✅ description
- ✅ **sku** (关键字段)
- ✅ **part_number** (关键字段)
- ✅ quantity
- ✅ unit
- ✅ target_price
- ✅ currency
- ✅ required_specs
- ✅ remarks

## ⚠️ 注意事项

1. **幂等性**: 脚本可以安全地多次执行，不会重复迁移已有数据
2. **不影响现有数据**: 只创建新记录，不修改或删除现有数据
3. **向后兼容**: `rfqs.items` JSONB 字段保持不变，作为后备方案
4. **新 RFQ**: 创建新 RFQ 时会自动创建 `rfq_items` 记录，无需手动迁移

## 🔧 故障排除

### 问题 1: 迁移后仍然看不到 SKU

**原因**: 原始数据中就没有 SKU 信息

**解决方案**: 
- 检查原始数据: `SELECT items FROM rfqs WHERE id = 'xxx';`
- 如果确实没有 SKU，需要手动补充数据

### 问题 2: 部分 RFQ 没有迁移

**原因**: 这些 RFQ 的 `items` 字段为空或 NULL

**解决方案**: 
- 这是正常的，只有包含产品数据的 RFQ 才会被迁移

### 问题 3: 迁移脚本执行失败

**原因**: 可能是权限问题或数据格式问题

**解决方案**:
1. 确保使用 Service Role Key 或有足够权限
2. 检查错误日志，定位具体问题
3. 可以手动逐个 RFQ 迁移

## 📝 手动迁移单个 RFQ

如果需要手动迁移特定的 RFQ，可以使用以下 SQL：

```sql
-- 替换 'YOUR_RFQ_ID' 为实际的 RFQ ID
INSERT INTO rfq_items (
    rfq_id,
    product_name,
    sku,
    part_number,
    quantity,
    unit,
    sort_order
)
SELECT 
    'YOUR_RFQ_ID',
    item->>'product_name',
    item->>'sku',
    item->>'part_number',
    (item->>'quantity')::INTEGER,
    COALESCE(item->>'unit', 'PCS'),
    ROW_NUMBER() OVER () - 1
FROM rfqs r,
     jsonb_array_elements(r.items) AS item
WHERE r.id = 'YOUR_RFQ_ID';
```

## 🎉 迁移完成后

- ✅ 所有 RFQ 详情页面都能正确显示 SKU 和 Part Number
- ✅ RFQ 比价页面能显示完整的产品信息
- ✅ 供应商报价录入页面能看到产品编号
- ✅ 新创建的 RFQ 会自动包含完整数据
