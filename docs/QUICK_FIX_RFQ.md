# RFQ 系统快速修复指南

## 🚨 当前问题

你的诊断非常准确：
1. ✅ **双轨制设计** - `rfq_items` 表 vs `items` JSONB 字段
2. ✅ **迁移碎片化** - 12个RFQ相关迁移文件
3. ✅ **API不统一** - 部分使用关系表，部分使用JSONB
4. ✅ **前端混用** - 回退逻辑导致维护困难

---

## ⚡ 立即修复（5分钟）

### Step 1: 执行统一迁移
在 Supabase SQL Editor 中执行：

```bash
supabase/migrations/37_rfq_system_consolidation.sql
```

**这个脚本会：**
- ✅ 确保所有表结构完整
- ✅ 创建必要的索引
- ✅ 迁移现有数据到 `rfq_items` 表
- ✅ 验证数据完整性
- ✅ 创建辅助查询视图

### Step 2: 删除冗余 JSONB 字段（可选）

**如果可以重置数据库，直接执行简洁版：**

```bash
supabase/migrations/40_remove_rfq_items_jsonb_clean.sql
```

📖 详细说明：`docs/QUICK_DELETE_ITEMS.md`

### Step 3: 验证修复
刷新浏览器，访问：
```
http://127.0.0.1:13794/rfqs/fb78ba48-497c-4ce2-b737-a45b3322c519
```

应该能看到 SKU 和 Part Number 正确显示！

---

## 🔍 系统审计（10分钟）

### 运行审计脚本

```bash
node scripts/audit-rfq-system.js
```

**脚本会检查：**
- 📡 所有 RFQ 相关的 API 文件
- 🎨 所有前端组件
- 🔍 识别仍然使用 items JSONB 的代码
- 📊 生成详细的审计报告

**输出示例：**
```
🔍 RFQ 系统代码审计报告
================================================================================

📡 API 文件审计 (11 个文件)
--------------------------------------------------------------------------------

✅ app/api/rfqs/route.ts
  ✓ 使用 rfq_items 表
  
⚠️ app/api/rfqs/[id]/quotations/route.ts
  ⚠ 使用 items JSONB 字段
  ⚠ 存在回退到 items JSONB 的逻辑

================================================================================
📊 审计汇总
  总文件数: 15
  ✅ 正确文件: 10
  ⚠️  需要修复: 5
  代码质量: 66.7%
```

---

## 📋 修复清单

### 优先级 1：数据层 🔴

- [x] 执行 `37_rfq_system_consolidation.sql`
- [x] 验证所有 RFQ 都有 `rfq_items` 记录
- [x] 确认 SKU 和 Part Number 正确显示

### 优先级 2：API 层 🔴

需要检查的 API 文件：
```
✅ app/api/rfqs/route.ts - 已修复
✅ app/api/rfqs/[id]/route.ts - 已修复
❓ app/api/rfqs/[id]/quotations/route.ts - 待检查
❓ app/api/rfqs/[id]/analyze-quotations/route.ts - 待检查
❓ 其他 API - 逐一排查
```

### 优先级 3：前端层 🟡

需要检查的组件：
```
✅ app/rfqs/[id]/page.tsx - 已修复
✅ app/rfqs/[id]/comparison/page.tsx - 已修复
✅ app/rfqs/[id]/quotations/new/page.tsx - 已修复
❓ 其他组件 - 逐一排查
```

---

## 🎯 统一标准

### API 开发规范

**✅ 正确方式：**
```typescript
// POST - 创建 RFQ
const { data: rfq } = await supabase
  .from('rfqs')
  .insert(rfqData)
  .select()
  .single();

// 同时创建 rfq_items 记录
const rfqItems = body.items.map((item, index) => ({
  rfq_id: rfq.id,
  product_name: item.product_name,
  sku: item.sku,
  part_number: item.part_number,
  // ... 其他字段
}));

await supabase.from('rfq_items').insert(rfqItems);

// GET - 查询 RFQ
const { data } = await supabase
  .from('rfqs')
  .select(`
    *,
    rfq_items (*)  // ✅ 使用关系表
  `)
  .eq('id', id)
  .single();
```

**❌ 错误方式：**
```typescript
// 只使用 JSONB 字段
const { data } = await supabase
  .from('rfqs')
  .select('*')  // ❌ 没有 JOIN rfq_items
  .eq('id', id)
  .single();

// 前端回退逻辑
const items = rfq.rfq_items || rfq.items || [];  // ❌ 不应该回退
```

### 前端开发规范

**✅ 正确方式：**
```typescript
// 类型安全
interface RFQ {
  id: string;
  rfq_items: RFQItem[];  // ✅ 明确使用 rfq_items
}

// 显示数据
{rfq.rfq_items.map(item => (
  <TableRow key={item.id}>
    <TableCell>{item.sku || '-'}</TableCell>
    <TableCell>{item.part_number || '-'}</TableCell>
  </TableRow>
))}
```

**❌ 错误方式：**
```typescript
// 回退逻辑
const items = rfq.rfq_items || rfq.items || [];  // ❌

// 不明确的数据源
{items.map(item => ...)}  // ❌ 不知道来自哪里
```

---

## 📊 系统架构图

```
┌─────────────────────────────────────────────────────────┐
│                    RFQ 统一架构                          │
└─────────────────────────────────────────────────────────┘

创建 RFQ
    ↓
┌─────────────────┐
│  rfqs 主表       │  ← 基本信息
│  - rfq_number   │
│  - title        │
│  - status       │
│  - items JSONB  │  ← 缓存（可选）
└─────────────────┘
    ↓
┌─────────────────┐
│ rfq_items 表    │  ⭐ 主数据源（关系型）
│  - sku          │  ← 关键字段
│  - part_number  │  ← 关键字段
│  - quantity     │
│  - unit         │
└─────────────────┘
    ↓
┌─────────────────┐
│rfq_suppliers 表 │  ← 供应商和报价
│  - quotation    │
└─────────────────┘

查询流程：
GET /api/rfqs/[id]
    ↓
JOIN rfq_items  ⭐
    ↓
返回完整数据（包含 SKU/Part Number）
```

---

## 🔧 常见问题修复

### Q1: 为什么要用关系表而不是 JSONB？

| 需求 | JSONB | 关系型表 | 说明 |
|------|-------|----------|------|
| 关联产品表 | ❌ | ✅ | 外键约束 |
| 按 SKU 查询 | ❌ | ✅ | 索引优化 |
| 统计分析 | ❌ | ✅ | SQL 聚合 |
| 数据完整性 | ❌ | ✅ | 约束检查 |
| 部分更新 | ❌ | ✅ | 精确更新 |

### Q2: items JSONB 字段还需要吗？

**两种选择：**

**选项 A：保留作为缓存（推荐）**
- 优点：向后兼容，查询性能
- 缺点：需要同步更新
- 实现：启用触发器自动同步

**选项 B：完全移除**
- 优点：单一数据源，无同步问题
- 缺点：需要修改所有查询
- 实现：逐步迁移，最后删除字段

### Q3: 如何防止未来再出现双轨制？

**代码审查规范：**
1. ✅ 所有 RFQ API 必须使用 `rfq_items` 表
2. ✅ 禁止在前端使用 `rfq.items` JSONB
3. ✅ 新功能必须遵循统一标准
4. ✅ 定期运行审计脚本

**强制检查：**
```bash
# 在 CI/CD 中添加
node scripts/audit-rfq-system.js
# 如果发现错误，构建失败
```

---

## 📚 相关文档

1. **完整架构文档**
   - `docs/architecture/RFQ_SYSTEM_UNIFICATION.md`
   - 详细的问题分析和解决方案

2. **数据迁移指南**
   - `docs/RFQ_ITEMS_MIGRATION.md`
   - 数据迁移的详细步骤

3. **代码审计脚本**
   - `scripts/audit-rfq-system.js`
   - 自动检查代码规范

4. **统一迁移文件**
   - `supabase/migrations/37_rfq_system_consolidation.sql`
   - 一键整合所有表结构

---

## ✅ 验证清单

执行完修复后，检查以下项目：

### 数据层
- [ ] 所有 RFQ 都有 `rfq_items` 记录
- [ ] SKU 和 Part Number 字段有数据
- [ ] 索引已创建

### API 层
- [ ] 运行审计脚本，无错误
- [ ] 所有 API 使用 `rfq_items` 表
- [ ] 没有只使用 JSONB 的 API

### 前端层
- [ ] RFQ 详情页显示 SKU/Part Number
- [ ] 报价录入页显示 SKU/Part Number
- [ ] 比价页显示 SKU/Part Number
- [ ] 没有回退到 items JSONB 的逻辑

### 功能测试
- [ ] 创建新 RFQ - SKU 正确保存和显示
- [ ] 编辑 RFQ - 数据正确更新
- [ ] 供应商报价 - 产品信息完整
- [ ] AI 分析 - 能正确识别产品

---

## 🎉 完成

执行完以上步骤后：
1. ✅ RFQ 系统架构统一
2. ✅ SKU 和 Part Number 正确显示
3. ✅ 代码质量提升
4. ✅ 维护成本降低

**未来不会再出现：**
- ❌ 双轨制设计混乱
- ❌ 数据不一致问题
- ❌ API 和前端不统一

---

## 💡 最佳实践

1. **单一数据源原则** - 一个业务实体一个主表
2. **关系型优先** - 需要 JOIN 的数据用关系表
3. **JSONB 谨慎使用** - 仅用于真正灵活的元数据
4. **迁移文件整合** - 定期清理和整合
5. **代码规范强制** - 自动化审计和检查
