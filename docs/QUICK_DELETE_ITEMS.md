# 快速删除 items JSONB 字段

## ⚡ 简洁版 - 无备份负担

既然可以直接重置数据库，这里是最简洁的执行方案。

---

## 🚀 一键执行（2分钟）

### 在 Supabase SQL Editor 中执行：

```sql
supabase/migrations/40_remove_rfq_items_jsonb_clean.sql
```

**就这么简单！**

---

## 📊 脚本做了什么

1. ✅ 检查数据状态（不阻断）
2. ✅ 删除相关触发器和函数
3. ✅ 删除 `rfqs.items` 字段
4. ✅ 更新表注释
5. ✅ 验证删除结果

**无备份、无冗余、直接删除。**

---

## ✅ 预期输出

```
=== 删除 items JSONB 字段 ===

📊 数据统计：
  有 items 数据的 RFQ: X
  有 rfq_items 记录的 RFQ: X

🗑️ 清理触发器和函数...
✅ 已清理

🗑️ 删除 items JSONB 字段...
✅ items 字段已删除

🔍 验证系统状态...
✅ 验证完成：
  ✓ items 字段已删除
  ✓ RFQ 总数: X
  ✓ rfq_items 总数: X

=====================================================
✅ 删除完成！
=====================================================
```

---

## 🔍 验证（5分钟）

### 1. 刷新浏览器

访问 RFQ 页面，确认：
- [ ] 列表页正常
- [ ] 详情页 SKU/Part Number 显示正确
- [ ] 创建/编辑功能正常

### 2. 检查控制台

打开浏览器开发者工具：
- [ ] 无 API 错误
- [ ] 无字段缺失错误

### 3. 数据库验证

```sql
-- 确认字段已删除
SELECT column_name 
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'rfqs' 
AND column_name = 'items';
-- 应该返回空

-- 确认数据完整
SELECT COUNT(*) FROM rfq_items;
-- 应该有数据
```

---

## 🎯 完成！

删除后的架构：

```
✅ 单一数据源
rfq_items 表
├── sku
├── part_number
└── 所有产品数据

❌ 无冗余字段
rfqs 表
└── 不再有 items JSONB
```

---

## 💡 API 查询示例

### 查询 RFQ 及产品

```typescript
// ✅ 正确方式
const { data } = await supabase
  .from('rfqs')
  .select(`
    *,
    rfq_items (*)
  `)
  .eq('id', rfqId)
  .single();

// 使用数据
data.rfq_items.forEach(item => {
  console.log(item.sku, item.part_number);
});
```

---

## 🔧 如需恢复数据

如果是全新数据库或需要重新初始化：

```sql
-- 执行完整的迁移序列
-- 37_rfq_system_consolidation.sql - 统一架构
-- 40_remove_rfq_items_jsonb_clean.sql - 删除冗余
```

---

## ✅ 就这么简单

- **无备份表**
- **无复杂逻辑**
- **无回滚负担**
- **直接删除**

适合：
- ✅ 开发环境
- ✅ 可重置的数据库
- ✅ 全新项目
- ✅ 测试环境

---

**现在就执行吧！** 🚀
