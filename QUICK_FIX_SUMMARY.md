# 采购订单保存错误 - 快速修复总结

## ✅ 已完成的修复

### 1. 代码修复（立即生效）

**文件**: `app/purchase-orders/new/page.tsx`

#### 修改内容：

1. **改进错误处理**
   - 增强了 `handleSaveDraft` 和 `handleSaveAndSend` 的错误信息显示
   - 现在会显示详细的 Supabase 错误消息，而不是空对象 `{}`

2. **条件性字段插入**
   - 将 `terms_and_conditions` 字段设为可选
   - 只在该字段有值时才尝试插入
   - 避免因缺少字段导致的插入失败

### 2. 数据库 Migration（需要应用）

**文件**: `supabase/migrations/80_add_terms_to_purchase_orders.sql`

#### Migration 内容：
```sql
ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS terms_and_conditions TEXT;
```

此 migration 会永久解决问题，添加缺失的字段。

## 🚀 立即可用

代码修复已完成，现在应该可以：

1. ✅ 创建采购订单（不填写条款和条件）
2. ✅ 看到清晰的错误消息（如果仍有其他问题）
3. ✅ 正常保存草稿或发送订单

## 📋 后续操作（推荐）

为了完全支持条款和条件功能，请应用数据库 migration：

### 选项 A: 使用 Supabase 仪表板（最简单）

1. 访问 https://supabase.com/dashboard
2. 选择你的项目
3. 点击 "SQL Editor"
4. 粘贴以下 SQL：
   ```sql
   ALTER TABLE purchase_orders
   ADD COLUMN IF NOT EXISTS terms_and_conditions TEXT;
   
   COMMENT ON COLUMN purchase_orders.terms_and_conditions IS '采购订单的条款和条件';
   ```
5. 点击 "Run"

### 选项 B: 使用脚本

```powershell
cd D:\AlustarsCRM\scripts
.\apply-migration-80.ps1
```

## 🔍 问题分析

### 根本原因
`purchase_orders` 表缺少 `terms_and_conditions` 字段，但代码尝试插入该字段。

### 原始错误
- 错误显示为 `保存失败: {}`（空对象）
- 实际是 Supabase 返回的字段不存在错误
- 错误处理不够完善，无法提取详细信息

### 解决方案
1. **短期**：条件性插入，避免错误
2. **长期**：添加数据库字段，完全支持功能

## 📁 相关文件

- ✅ `app/purchase-orders/new/page.tsx` - 已修复
- ✅ `supabase/migrations/80_add_terms_to_purchase_orders.sql` - 已创建
- ✅ `scripts/apply-migration-80.ps1` - 辅助工具
- ✅ `FIX_PURCHASE_ORDER_SAVE_ERROR.md` - 详细文档

## 🧪 测试建议

1. 尝试创建新的采购订单
2. 不填写条款和条件 → 应该成功
3. 填写条款和条件 → 应用 migration 后才会保存
4. 检查错误消息 → 应该清晰可读

## ⏰ 时间线

- **立即可用**: 代码修复（无条款和条件支持）
- **5分钟**: 应用 migration（完全支持）

---

**状态**: ✅ 临时修复已完成，等待应用 migration 以完全启用功能
