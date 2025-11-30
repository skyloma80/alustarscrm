# RFQ 系统架构统一方案

## 🔍 问题诊断

### 当前状况
RFQ系统存在**双轨制设计**，导致数据不一致和维护困难：

#### 1. 数据存储层面
- **方案A（关系型）**: `rfq_items` 表 - 正确的关系型设计
- **方案B（JSONB）**: `rfqs.items` 字段 - 作为"兼容层"添加

#### 2. 迁移文件碎片化
共12个RFQ相关迁移文件，缺乏整体规划：

```
09_rfq_tables.sql                    ← 最初版本
18_add_ai_analysis_to_rfq.sql        ← 添加AI分析
19_rfq_quotation_tables.sql          ← 报价表
23_create_new_rfq_structure.sql      ← 新结构（rfq_items表）
24_fix_rfq_product_selections.sql    ← 修复产品选择
25_remove_old_rfq_tables.sql         ← 删除旧表
26_create_rfq_suppliers_table.sql    ← 供应商关联表
28_add_attachments_to_rfqs.sql       ← 添加附件
29_add_items_to_rfqs.sql             ← 添加JSONB items（问题根源）
33_add_sent_at_to_rfqs.sql           ← 添加发送时间
34_add_quotation_to_rfq_suppliers.sql ← 报价字段
36_migrate_existing_rfq_items.sql    ← 迁移补丁
```

#### 3. API层面不一致
- 部分API使用 `rfq_items` 表
- 部分API使用 `rfqs.items` JSONB字段
- 查询和插入逻辑混乱

#### 4. 前端层面混用
- 有些组件优先使用 `rfq_items`
- 有些组件回退到 `items`
- 增加了维护成本

---

## 🎯 统一方案

### 核心原则

1. **单一数据源**: `rfq_items` 关系型表为主
2. **JSONB作为缓存**: `rfqs.items` 仅作为查询优化的冗余字段（可选）
3. **API统一**: 所有API统一使用 `rfq_items` 表
4. **迁移整合**: 合并碎片化的迁移文件

---

## 📋 统一实施计划

### Phase 1: 数据层统一（优先级：🔴 高）

#### 1.1 确定最终表结构

**主表**: `public.rfqs`
```sql
- id, rfq_number, title, description
- project_id, customer_id
- currency, incoterm, payment_terms
- status, ai_analysis
- items JSONB (可选，作为查询缓存)
- created_by, created_at, updated_at
```

**明细表**: `public.rfq_items` ⭐ 主数据源
```sql
- id, rfq_id, product_id
- product_name, product_name_cn, description
- sku, part_number (核心字段)
- quantity, unit, target_price, currency
- required_specs, sort_order, remarks
- created_at, updated_at
```

**供应商关联**: `public.rfq_suppliers`
```sql
- id, rfq_id, supplier_id
- quotation JSONB (供应商报价)
- sent_at, responded_at
- created_at, updated_at
```

#### 1.2 创建统一的迁移文件

创建 `37_rfq_system_consolidation.sql`:
```sql
-- 1. 确保 rfq_items 表结构完整
-- 2. 为所有现有RFQ创建rfq_items记录
-- 3. 添加必要的索引和约束
-- 4. 添加触发器（可选：同步更新JSONB缓存）
```

### Phase 2: API层统一（优先级：🔴 高）

#### 2.1 制定API标准

**所有RFQ API必须**:
1. ✅ 使用 `rfq_items` 表作为产品数据源
2. ✅ 创建RFQ时同时创建 `rfq_items` 记录
3. ✅ 查询RFQ时关联 `rfq_items` 表
4. ✅ 更新RFQ时同步更新 `rfq_items` 表

#### 2.2 需要修改的API文件

| API文件 | 当前状态 | 需要修改 |
|---------|----------|----------|
| `/api/rfqs/route.ts` | ✅ 已修复 | POST创建已修复 |
| `/api/rfqs/[id]/route.ts` | ✅ 已修复 | GET查询已修复 |
| `/api/rfqs/[id]/quotations/route.ts` | ❓ 待检查 | 可能需要修复 |
| `/api/rfqs/[id]/analyze-quotations/route.ts` | ❓ 待检查 | 使用rfq_items |
| 其他API | ❓ 待检查 | 逐一排查 |

### Phase 3: 前端层统一（优先级：🟡 中）

#### 3.1 前端数据访问规范

**统一数据访问模式**:
```typescript
// ✅ 正确方式：优先使用 rfq_items
const items = rfq.rfq_items || [];

// ❌ 错误方式：不应该回退到 items JSONB
const items = rfq.rfq_items || rfq.items || [];
```

**原因**: 如果 `rfq_items` 不存在，说明数据有问题，应该修复数据，而不是回退到JSONB。

#### 3.2 需要修改的前端文件

| 组件 | 当前状态 | 需要修改 |
|------|----------|----------|
| `/app/rfqs/[id]/page.tsx` | ✅ 已修复 | 已优先使用rfq_items |
| `/app/rfqs/[id]/comparison/page.tsx` | ✅ 已修复 | 已优先使用rfq_items |
| `/app/rfqs/[id]/quotations/new/page.tsx` | ✅ 已修复 | 已优先使用rfq_items |
| 其他组件 | ❓ 待检查 | 逐一排查 |

### Phase 4: 迁移文件整合（优先级：🟢 低）

#### 4.1 整合策略

**保留的迁移文件**:
- `23_create_new_rfq_structure.sql` - 基础结构
- `26_create_rfq_suppliers_table.sql` - 供应商表
- `37_rfq_system_consolidation.sql` - 统一整合（新建）

**可以废弃的迁移文件**（已合并到上述文件）:
- `24_fix_rfq_product_selections.sql`
- `28_add_attachments_to_rfqs.sql`
- `29_add_items_to_rfqs.sql`
- `33_add_sent_at_to_rfqs.sql`
- `36_migrate_existing_rfq_items.sql`

**注意**: 不建议删除已执行的迁移文件，但可以：
1. 标记为已废弃（重命名添加 `.deprecated`）
2. 在新项目中使用整合后的版本
3. 保留文档说明演进历史

---

## 🚀 执行步骤

### Step 1: 立即执行（修复现有数据）

```bash
# 1. 执行数据迁移
# 在 Supabase SQL Editor 中执行
supabase/migrations/36_migrate_existing_rfq_items.sql
```

### Step 2: 代码审计（1-2天）

```bash
# 1. 审计所有API
- 检查是否使用 rfq_items 表
- 修复仍然使用 items JSONB 的代码

# 2. 审计所有前端组件
- 移除 items JSONB 的回退逻辑
- 统一使用 rfq_items
```

### Step 3: 创建整合迁移（可选，用于新项目）

创建 `37_rfq_system_consolidation.sql`，整合所有RFQ相关的表结构。

### Step 4: 文档和规范（持续）

- ✅ 创建本文档
- ⬜ 创建API开发规范
- ⬜ 创建前端组件规范
- ⬜ 更新开发者文档

---

## 📊 JSONB vs 关系型表对比

### 何时使用 JSONB?

**适合场景**:
- ✅ 历史快照（不需要JOIN）
- ✅ 日志和审计数据
- ✅ 灵活的元数据

**不适合场景**:
- ❌ 需要JOIN关联查询
- ❌ 需要完整性约束
- ❌ 需要索引优化

### RFQ Items 为什么用关系型表?

| 需求 | JSONB | 关系型表 |
|------|-------|----------|
| 关联产品表 | ❌ 困难 | ✅ 简单 |
| 按SKU查询 | ❌ 性能差 | ✅ 索引优化 |
| 统计分析 | ❌ 复杂 | ✅ SQL聚合 |
| 数据完整性 | ❌ 无约束 | ✅ 外键约束 |
| 更新部分字段 | ❌ 需要全量更新 | ✅ 精确更新 |

**结论**: RFQ Items 必须使用关系型表。

---

## 🔧 迁移后的系统架构

### 数据流图

```
创建RFQ
    ↓
插入 rfqs 表
    ↓
插入 rfq_items 表（主数据）⭐
    ↓
[可选] 更新 rfqs.items JSONB（查询缓存）
    ↓
查询RFQ详情
    ↓
JOIN rfq_items 表 ⭐
    ↓
返回完整数据（包含SKU、Part Number）
```

### API标准模式

```typescript
// POST /api/rfqs - 创建RFQ
1. 插入 rfqs 主记录
2. 批量插入 rfq_items 记录 ⭐
3. [可选] 同步更新 items JSONB
4. 返回完整数据

// GET /api/rfqs/[id] - 查询RFQ
1. 查询 rfqs 主记录
2. JOIN rfq_items 表 ⭐
3. JOIN rfq_suppliers 表
4. 返回完整数据

// PUT /api/rfqs/[id] - 更新RFQ
1. 更新 rfqs 主记录
2. 更新/删除/插入 rfq_items 记录 ⭐
3. [可选] 同步更新 items JSONB
4. 返回完整数据
```

---

## ⚠️ 迁移风险和注意事项

### 风险评估

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| 数据丢失 | 🔴 高 | 备份数据库 + 幂等迁移脚本 |
| API中断 | 🟡 中 | 逐步迁移 + 回退方案 |
| 前端报错 | 🟢 低 | TypeScript类型检查 |

### 回退方案

如果迁移后出现问题：
1. `rfqs.items` JSONB字段仍然保留
2. 可以快速回退到使用JSONB
3. 不会丢失数据

---

## ✅ 验证清单

### 数据层验证
- [ ] 所有RFQ都有对应的 rfq_items 记录
- [ ] rfq_items 包含完整的 SKU 和 Part Number
- [ ] 外键约束正常工作
- [ ] 索引已创建且有效

### API层验证
- [ ] POST /api/rfqs 创建 rfq_items
- [ ] GET /api/rfqs/[id] 返回 rfq_items
- [ ] PUT /api/rfqs/[id] 更新 rfq_items
- [ ] 所有报价相关API使用 rfq_items

### 前端验证
- [ ] RFQ详情页显示SKU和Part Number
- [ ] RFQ比价页显示SKU和Part Number
- [ ] 供应商报价录入页显示SKU和Part Number
- [ ] RFQ列表页正常加载

### 性能验证
- [ ] 查询性能未下降
- [ ] JOIN查询使用索引
- [ ] 大数据量测试通过

---

## 📚 参考资源

### 相关文档
- `docs/RFQ_ITEMS_MIGRATION.md` - 数据迁移指南
- `supabase/migrations/23_create_new_rfq_structure.sql` - RFQ表结构
- `supabase/migrations/36_migrate_existing_rfq_items.sql` - 数据迁移脚本

### 代码示例
- `app/api/rfqs/route.ts` - 标准API实现
- `app/rfqs/[id]/page.tsx` - 标准前端组件

---

## 🎯 下一步行动

### 立即执行
1. ✅ 执行 36_migrate_existing_rfq_items.sql
2. ⬜ 审计所有 API 文件
3. ⬜ 审计所有前端组件

### 本周完成
4. ⬜ 修复所有使用 items JSONB 的代码
5. ⬜ 添加完整的测试覆盖
6. ⬜ 更新开发者文档

### 长期改进
7. ⬜ 创建统一的迁移文件（新项目用）
8. ⬜ 考虑是否移除 items JSONB 字段
9. ⬜ 建立代码审查规范

---

## 💡 经验教训

### 避免双轨制设计
- ❌ 不要同时维护两套数据方案
- ❌ 不要"为了兼容"添加冗余字段
- ✅ 制定明确的数据架构标准
- ✅ 强制API遵循统一规范

### 迁移文件管理
- ❌ 避免过多碎片化的迁移文件
- ✅ 定期整合和清理迁移历史
- ✅ 每个迁移文件应该是完整的功能单元

### API设计原则
- ✅ 单一数据源原则
- ✅ 明确的数据流向
- ✅ 完整的错误处理
- ✅ 清晰的文档说明
