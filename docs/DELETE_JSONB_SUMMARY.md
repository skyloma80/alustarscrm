# 删除 items JSONB 字段 - 总结

## 🎯 目标

删除 `rfqs.items` JSONB 字段，使用单一数据源 `rfq_items` 表。

---

## 📁 相关文件

### 推荐使用（简洁版）✅

#### 1. 统一迁移脚本
```
supabase/migrations/37_rfq_system_consolidation.sql
```
- 整合所有 RFQ 表结构
- 迁移数据到 rfq_items 表
- 验证数据完整性

#### 2. 删除 JSONB 字段（简洁版）
```
supabase/migrations/40_remove_rfq_items_jsonb_clean.sql
```
- ⚡ 无备份、无负担
- 直接删除冗余字段
- 适合可重置的数据库

#### 3. 快速执行指南
```
docs/QUICK_DELETE_ITEMS.md
```
- 2分钟执行
- 5分钟验证
- 超简洁流程

---

### 备选方案（带备份）

如果需要生产环境保护措施：

#### 1. 渐进式废弃
```
supabase/migrations/38_deprecate_rfq_items_jsonb.sql
```
- 标记字段为废弃
- 创建标准视图
- 观察期方案

#### 2. 完整删除（带备份）
```
supabase/migrations/40_remove_rfq_items_jsonb_immediate.sql
```
- 创建备份表
- 完整安全检查
- 回滚方案

#### 3. 详细执行清单
```
docs/IMMEDIATE_DELETION_CHECKLIST.md
```
- 完整的执行步骤
- 验证清单
- 回滚方案

---

## ⚡ 推荐流程（开发/测试环境）

### 方案：简洁直接

**执行时间：** 7分钟

```bash
# Step 1: 统一架构（5分钟）
在 Supabase SQL Editor 执行：
supabase/migrations/37_rfq_system_consolidation.sql

# Step 2: 删除冗余（2分钟）
在 Supabase SQL Editor 执行：
supabase/migrations/40_remove_rfq_items_jsonb_clean.sql

# Step 3: 验证功能（5分钟）
刷新浏览器，测试 RFQ 功能
```

**特点：**
- ✅ 无备份表
- ✅ 无复杂逻辑
- ✅ 直接删除
- ✅ 清爽简洁

---

## 🛡️ 备选流程（生产环境）

### 方案：渐进安全

**执行时间：** 1-4周

```bash
# Phase 1: 标记废弃（立即）
supabase/migrations/38_deprecate_rfq_items_jsonb.sql

# Phase 2: 观察期（1-4周）
运行审计、监控日志、全面测试

# Phase 3: 最终删除（确认后）
supabase/migrations/40_remove_rfq_items_jsonb_immediate.sql
```

**特点：**
- ✅ 创建备份表
- ✅ 完整安全检查
- ✅ 可以回滚
- ✅ 适合生产环境

---

## 📋 对比表

| 特性 | 简洁版 | 完整版 |
|------|--------|--------|
| **备份表** | ❌ | ✅ |
| **执行时间** | 2分钟 | 2分钟 |
| **安全检查** | 简单 | 详细 |
| **回滚方案** | 无 | 多种 |
| **适用场景** | 开发/测试 | 生产环境 |
| **脚本大小** | 100行 | 300行 |
| **文档复杂度** | 低 | 高 |

---

## 🎯 你的选择

### 如果可以重置数据库 → 简洁版 ✅

**执行：**
1. `37_rfq_system_consolidation.sql`
2. `40_remove_rfq_items_jsonb_clean.sql`

**参考：**
- `docs/QUICK_DELETE_ITEMS.md`

---

### 如果需要保护生产数据 → 完整版

**执行：**
1. `37_rfq_system_consolidation.sql`
2. `38_deprecate_rfq_items_jsonb.sql`（标记废弃）
3. 观察 1-4 周
4. `40_remove_rfq_items_jsonb_immediate.sql`（最终删除）

**参考：**
- `docs/IMMEDIATE_DELETION_CHECKLIST.md`
- `docs/architecture/REMOVE_JSONB_DECISION.md`

---

## ✅ 删除后的系统

### 架构清晰

```
rfqs 表
├── id
├── rfq_number
├── title
└── ... (无 items 字段)

rfq_items 表 ⭐ 唯一数据源
├── id
├── rfq_id
├── sku
├── part_number
├── quantity
└── ...
```

### API 统一

```typescript
// ✅ 标准查询
const { data } = await supabase
  .from('rfqs')
  .select(`
    *,
    rfq_items (*)
  `)
  .eq('id', rfqId)
  .single();
```

### 前端简洁

```typescript
// ✅ 清晰的数据源
rfq.rfq_items.map(item => (
  <div>
    <span>{item.sku}</span>
    <span>{item.part_number}</span>
  </div>
))
```

---

## 🎉 完成

选择适合你的方案，执行即可！

- **开发环境** → 简洁版（推荐）
- **生产环境** → 完整版（安全）

**都能达到同样的目标：单一数据源，架构统一。**
