# 立即删除 items JSONB 字段 - 执行清单

## ⚡ 方案 A：立即删除

你选择了最直接的方案，以下是完整的执行指南。

---

## ⚠️ 执行前必读

### 风险评估
- 🔴 **高风险操作** - 删除后无法通过迁移回滚
- 🔴 **不可逆** - 只能从备份恢复
- 🟡 **需要停机** - 建议在低峰期执行
- 🟢 **已有备份** - 脚本会自动创建快照

### 前置条件
- [ ] ✅ 已运行统一迁移 `37_rfq_system_consolidation.sql`
- [ ] ✅ 数据库已有完整备份
- [ ] ✅ 已在测试环境验证（可选）
- [ ] ✅ 了解回滚方案

---

## 🚀 执行步骤

### Step 1: 最后检查（5分钟）

运行代码审计，确认无依赖：

```bash
node scripts/audit-rfq-system.js
```

**预期结果：**
```
✅ 正确文件: 10+
⚠️  需要修复: 0
代码质量: 100%
```

如果有警告，先修复再继续。

---

### Step 2: 备份数据库（5-10分钟）

#### 选项 A: Supabase Dashboard 备份
1. 登录 Supabase Dashboard
2. Settings → Database → Backups
3. 创建手动备份

#### 选项 B: 命令行备份
```bash
# 使用 pg_dump
pg_dump -h your-host -U postgres -d your-database > backup_before_deletion.sql
```

**验证备份：**
- [ ] 备份文件存在
- [ ] 文件大小合理（不是0字节）
- [ ] 记录备份时间和位置

---

### Step 3: 执行删除（2分钟）

在 **Supabase SQL Editor** 中执行：

```sql
-- 复制并执行此文件
supabase/migrations/40_remove_rfq_items_jsonb_immediate.sql
```

**脚本会自动：**
1. ✅ 安全检查数据完整性
2. ✅ 创建数据快照到 `rfqs_items_backup` 表
3. ✅ 删除相关触发器和函数
4. ✅ 删除 `items` 字段
5. ✅ 创建标准视图
6. ✅ 验证系统完整性

**执行过程：**
```
=== 删除前安全检查 ===
📊 数据统计：
  有 items 数据的 RFQ: 5
  有 rfq_items 记录的 RFQ: 5
  items JSONB 总记录数: 12
  rfq_items 表总记录数: 12

✅ 数据完整性检查通过！

📸 创建数据快照...
✅ 数据快照已创建到 rfqs_items_backup 表

🗑️ 清理相关触发器和函数...
✅ 触发器和函数已清理

🗑️ 删除 items JSONB 字段...
✅ items 字段已成功删除

🔍 验证系统完整性...
✅ 验证通过

✅ items JSONB 字段删除完成！
```

---

### Step 4: 验证功能（10分钟）

#### 4.1 刷新浏览器

访问所有 RFQ 相关页面：

**必测功能：**
- [ ] RFQ 列表页 - 正常加载
- [ ] RFQ 详情页 - SKU/Part Number 正确显示
- [ ] 创建新 RFQ - 可以添加产品
- [ ] 编辑 RFQ - 数据正确
- [ ] 供应商报价页 - 产品信息完整
- [ ] RFQ 比价页 - 正常对比
- [ ] AI 分析功能 - 正常工作

#### 4.2 检查浏览器控制台

打开开发者工具，检查是否有错误：
- [ ] 无 API 错误
- [ ] 无 TypeScript 错误
- [ ] 无数据加载失败

#### 4.3 检查数据库

在 Supabase SQL Editor 中验证：

```sql
-- 确认字段已删除
SELECT column_name 
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'rfqs' 
AND column_name = 'items';
-- 应该返回空结果

-- 确认备份存在
SELECT COUNT(*) FROM rfqs_items_backup;
-- 应该返回备份的记录数

-- 确认 rfq_items 数据完整
SELECT 
    COUNT(DISTINCT rfq_id) as rfq_count,
    COUNT(*) as items_count
FROM rfq_items;
-- 应该返回合理的数量

-- 测试视图
SELECT * FROM v_rfqs_with_items LIMIT 1;
-- 应该正常返回数据
```

---

### Step 5: 性能测试（可选）

对比删除前后的查询性能：

```sql
-- 测试查询性能
EXPLAIN ANALYZE
SELECT r.*, ri.*
FROM rfqs r
LEFT JOIN rfq_items ri ON ri.rfq_id = r.id
WHERE r.id = 'your-rfq-id';
```

---

### Step 6: 运行审计（2分钟）

再次运行审计脚本，确认无问题：

```bash
node scripts/audit-rfq-system.js
```

---

## ✅ 验证清单

删除完成后，确认以下所有项：

### 数据层
- [ ] `rfqs.items` 字段已删除
- [ ] `rfqs_items_backup` 表已创建
- [ ] `rfq_items` 表数据完整
- [ ] 所有 RFQ 都有对应的 rfq_items 记录

### 功能层
- [ ] 创建 RFQ 功能正常
- [ ] 查看 RFQ 详情正常
- [ ] 编辑 RFQ 功能正常
- [ ] 供应商报价功能正常
- [ ] RFQ 比价功能正常
- [ ] AI 分析功能正常

### 性能层
- [ ] 页面加载速度正常
- [ ] API 响应时间正常
- [ ] 无明显性能下降

### 代码层
- [ ] 审计脚本无错误
- [ ] 浏览器控制台无错误
- [ ] 所有测试通过

---

## 🔄 回滚方案（如果出现问题）

### 方法 1: 从快照恢复（推荐）

```sql
-- 1. 重新添加 items 字段
ALTER TABLE public.rfqs ADD COLUMN items JSONB DEFAULT '[]'::jsonb;

-- 2. 从备份表恢复数据
UPDATE public.rfqs r
SET items = b.items
FROM public.rfqs_items_backup b
WHERE r.id = b.id;

-- 3. 验证恢复
SELECT COUNT(*) 
FROM rfqs 
WHERE items IS NOT NULL AND jsonb_array_length(items) > 0;
```

### 方法 2: 从 rfq_items 重建

```sql
-- 1. 重新添加 items 字段
ALTER TABLE public.rfqs ADD COLUMN items JSONB DEFAULT '[]'::jsonb;

-- 2. 从 rfq_items 表重建数据
UPDATE public.rfqs r
SET items = (
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'product_id', ri.product_id,
            'product_name', ri.product_name,
            'sku', ri.sku,
            'part_number', ri.part_number,
            'quantity', ri.quantity,
            'unit', ri.unit,
            'target_price', ri.target_price,
            'currency', ri.currency,
            'remarks', ri.remarks
        ) ORDER BY ri.sort_order
    ), '[]'::jsonb)
    FROM public.rfq_items ri
    WHERE ri.rfq_id = r.id
);
```

### 方法 3: 完整数据库恢复

如果以上方法无效，恢复整个数据库备份：

```bash
# 恢复备份
psql -h your-host -U postgres -d your-database < backup_before_deletion.sql
```

---

## ⏱️ 时间估算

| 步骤 | 预估时间 | 实际时间 |
|------|---------|---------|
| 最后检查 | 5分钟 | ___ |
| 备份数据库 | 5-10分钟 | ___ |
| 执行删除 | 2分钟 | ___ |
| 验证功能 | 10分钟 | ___ |
| 运行审计 | 2分钟 | ___ |
| **总计** | **24-29分钟** | ___ |

---

## 📊 预期结果

### 删除前
```
rfqs 表
├── id
├── rfq_number
├── items (JSONB)    ← 冗余字段
└── ...

rfq_items 表
├── id
├── rfq_id
├── sku              ← 主数据
├── part_number      ← 主数据
└── ...
```

### 删除后
```
rfqs 表
├── id
├── rfq_number
└── ...              ← items 字段已删除

rfq_items 表
├── id
├── rfq_id
├── sku              ← 唯一数据源
├── part_number      ← 唯一数据源
└── ...

rfqs_items_backup 表 ← 新建
├── id
├── items            ← 备份数据
└── ...
```

---

## 🎯 成功标准

删除操作成功的标志：

1. ✅ **脚本执行无错误** - 所有检查通过
2. ✅ **功能完全正常** - 所有 RFQ 功能可用
3. ✅ **数据完整显示** - SKU/Part Number 正确
4. ✅ **性能无下降** - 响应时间正常
5. ✅ **备份已创建** - 可以随时回滚

---

## 📞 遇到问题？

### 常见问题

#### Q1: 执行时报错 "数据完整性检查失败"
**原因**: 有 RFQ 缺少 rfq_items 记录

**解决**:
```sql
-- 先运行数据迁移
supabase/migrations/37_rfq_system_consolidation.sql
```

#### Q2: 删除后页面报错 "items is undefined"
**原因**: 仍有代码使用 items JSONB 字段

**解决**:
1. 检查浏览器控制台，找到具体文件
2. 修改代码使用 `rfq_items` 或 `rfq.rfq_items`
3. 或临时回滚恢复字段

#### Q3: 性能明显下降
**原因**: 需要优化查询或添加索引

**解决**:
```sql
-- 检查索引
SELECT * FROM pg_indexes WHERE tablename = 'rfq_items';

-- 如需要，添加复合索引
CREATE INDEX IF NOT EXISTS idx_rfq_items_rfq_sku 
ON rfq_items(rfq_id, sku);
```

---

## 🎉 完成

执行完成后：

1. ✅ 系统使用单一数据源（rfq_items 表）
2. ✅ 架构清晰，无冗余字段
3. ✅ 维护成本降低
4. ✅ 有完整的备份可回滚

**下一步:**
- 继续使用系统
- 3个月后删除 `rfqs_items_backup` 表
- 更新团队文档

---

## 📚 相关文档

- `supabase/migrations/40_remove_rfq_items_jsonb_immediate.sql` - 删除脚本
- `docs/architecture/RFQ_SYSTEM_UNIFICATION.md` - 系统统一方案
- `docs/architecture/REMOVE_JSONB_DECISION.md` - 决策文档

---

**准备好了吗？开始执行吧！** 🚀
