# Migration 67 - 统一 created_by 字段

**目标**: 所有核心业务表统一使用 `created_by` 字段  
**日期**: 2025-12-08  
**文件**: `supabase/migrations/67_add_created_by_to_core_tables.sql`

---

## 📋 总览

### 影响的表（4个）

| 表名 | 操作 | 变化 |
|------|------|------|
| quotations | 重命名 | `prepared_by` → `created_by` |
| leads | 重命名 | `owner_id` → `created_by` |
| suppliers | 添加 | 新增 `created_by` 字段 |
| products | 添加 | 新增 `created_by` 字段 |

### 数据安全性

- ✅ **quotations 和 leads**: 字段重命名，数据完全保留
- ✅ **suppliers 和 products**: 添加字段，现有数据不受影响
- ✅ **外键和索引**: 自动更新，保持数据完整性

---

## 🚀 执行步骤

### 1. 应用 Migration

```bash
supabase db push
```

**预计时间**: < 1秒  
**数据影响**: 无数据丢失

### 2. 更新代码

**必须更新**：
- 所有使用 `quotations.prepared_by` 的代码 → 改为 `created_by`
- 所有使用 `leads.owner_id` 的代码 → 改为 `created_by`

**详细指南**: 查看 `CODE_UPDATE_GUIDE_FOR_CREATED_BY.md`

### 3. 测试验证

```bash
# 编译检查
npm run build

# 启动开发服务器测试
npm run dev
```

**测试清单**:
- [ ] 创建/编辑报价单
- [ ] 创建/编辑线索
- [ ] RFQ 转报价单
- [ ] Dashboard Recent Activity

---

## 📊 统一后的字段结构

### 所有表使用 created_by（22个）

**核心业务表**:
```typescript
interface BaseEntity {
  created_by: string  // UUID - 创建人
  created_at: string  // TIMESTAMPTZ - 创建时间
}

// 所有表都继承此结构
- quotations ✨ (重命名)
- leads ✨ (重命名)
- suppliers ✨ (新增)
- products ✨ (新增)
- projects
- orders
- rfqs
- purchase_orders
- customers
- tasks
- invoices
- ...
```

---

## ✅ 优势

1. **代码简洁**: 所有表使用相同字段名
2. **易于维护**: 查询代码完全一致
3. **类型安全**: TypeScript 类型定义统一
4. **向后兼容**: 重命名不丢失数据
5. **性能优秀**: 所有字段都有索引

---

## ⚠️ 注意事项

### 代码必须更新

```typescript
// ❌ Migration 前
.select('prepared_by')  // quotations
.select('owner_id')     // leads

// ✅ Migration 后
.select('created_by')   // 所有表统一
```

### 破坏性变更

- **quotations.prepared_by** 字段不再存在
- **leads.owner_id** 字段不再存在
- 使用这些字段的代码会报错

### 回滚方案

如果需要回滚：

```sql
-- 回滚 quotations
ALTER TABLE quotations RENAME COLUMN created_by TO prepared_by;

-- 回滚 leads
ALTER TABLE leads RENAME COLUMN created_by TO owner_id;

-- 回滚 suppliers
ALTER TABLE suppliers DROP COLUMN created_by;

-- 回滚 products
ALTER TABLE products DROP COLUMN created_by;
```

---

## 📁 相关文档

1. **`66_add_created_by_to_core_tables.sql`** - Migration 文件
2. **`DATABASE_CREATED_BY_FIELDS_SOLUTION.md`** - 完整技术方案
3. **`CODE_UPDATE_GUIDE_FOR_CREATED_BY.md`** - 代码更新指南
4. **`DATABASE_FIELDS_ANALYSIS_FOR_DASHBOARD.md`** - 原始分析报告

---

## 🎯 下一步

### 立即执行

1. ✅ 应用 Migration
2. ✅ 更新代码（使用更新指南）
3. ✅ 测试所有受影响功能

### 后续优化

1. 为 suppliers 和 products 的现有数据设置 created_by
2. 实现 Dashboard Recent Activity 功能
3. 添加"按创建人筛选"功能

---

## 📞 支持

如果遇到问题：

1. 检查 Migration 是否成功应用
2. 查看代码更新指南
3. 验证所有字段名已更新
4. 检查 TypeScript 编译错误
