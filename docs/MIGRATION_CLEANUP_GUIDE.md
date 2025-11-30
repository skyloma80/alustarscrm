# 迁移文件清理 - 快速指南

## 🎯 问题

**当前状态：** 41 个迁移文件，碎片化严重

**目标：** 减少到 28 个文件（减少 32%）

---

## ⚡ 快速执行（2分钟）

### 在项目根目录执行：

```powershell
# Windows PowerShell
.\supabase\migrations\cleanup_migrations.ps1
```

**脚本会自动：**
1. ✅ 创建 `_archived` 目录
2. ✅ 移动 13 个过时文件
3. ✅ 显示清理统计

---

## 📊 清理结果

### 归档的文件（13个）

**重复/过时：**
- `38_deprecate_rfq_items_jsonb.sql`
- `39_remove_rfq_items_jsonb.sql`
- `40_remove_rfq_items_jsonb_immediate.sql`
- `36_backfill_missing_skus.sql`

**RFQ碎片（已被37整合）：**
- `18_add_ai_analysis_to_rfq.sql`
- `19_rfq_quotation_tables.sql`
- `24_fix_rfq_product_selections.sql`
- `25_remove_old_rfq_tables.sql`
- `28_add_attachments_to_rfqs.sql`
- `29_add_items_to_rfqs.sql`
- `33_add_sent_at_to_rfqs.sql`
- `34_add_quotation_to_rfq_suppliers.sql`
- `36_migrate_existing_rfq_items.sql`

### 保留的文件（28个）

```
核心表结构 (01-11): 11个
存储配置 (12-15): 4个
功能扩展 (16-37): 12个
系统优化 (40): 1个

总计: 28个文件
```

---

## 🆕 新项目初始化

### 推荐方式：使用 clean_schema ⭐

```bash
# 按顺序执行 clean_schema 中的文件
01_base_functions.sql
02_user_system_tables.sql
...
11_document_processing_tables.sql

# 然后执行存储配置
12-15: 存储相关迁移
```

**优势：**
- ✅ 11个模块化文件，清晰易懂
- ✅ 无历史包袱，最佳实践
- ✅ 完整注释，易于维护

**文档：** `supabase/clean_schema/README.md`

---

### 备选方式：使用 00_init_new_project.sql

执行新项目初始化指引文件，会提示使用 clean_schema。

---

## 📋 验证清单

清理后检查：

- [ ] `_archived/` 目录已创建
- [ ] 13个文件已移至 `_archived/`
- [ ] `migrations/` 目录剩余28个SQL文件
- [ ] 系统功能正常（如已运行）

---

## 🔄 现有项目

### 不需要重新执行迁移

- ✅ 清理只是组织文件
- ✅ 不影响已运行的数据库
- ✅ `_archived/` 文件不再需要

### 如果需要重新初始化

1. 备份数据
2. 重置数据库
3. 使用 `clean_schema/` 初始化

---

## 📚 相关文档

| 文档 | 用途 |
|------|------|
| `supabase/migrations/README.md` | 完整的迁移指南 |
| `supabase/migrations/MIGRATION_CLEANUP_PLAN.md` | 详细的清理计划 |
| `supabase/clean_schema/README.md` | 纯净架构说明 |
| `docs/QUICK_FIX_RFQ.md` | RFQ快速修复 |

---

## 💡 最佳实践

### 未来避免碎片化

1. **功能完整后再迁移** - 不要为小改动创建文件
2. **定期整合** - 每季度清理一次
3. **使用版本快照** - 重大版本保存到 clean_schema
4. **描述性命名** - 清楚说明用途
5. **删除测试迁移** - 不要提交临时测试

---

## 🎉 完成

清理后的目录结构：

```
supabase/
├── clean_schema/          ⭐ 新项目用这里
│   └── 01-11: 模块化SQL
│
├── migrations/            📂 现有项目用这里
│   ├── 01-11: 核心表
│   ├── 12-15: 存储
│   ├── 16-40: 功能和优化
│   └── _archived/         🗄️ 过时文件
│
└── seeds/
```

**清理前：** 41个文件 😵  
**清理后：** 28个文件 ✨  
**减少：** 32% 🎯

---

**现在就执行清理脚本吧！** 🚀

```powershell
.\supabase\migrations\cleanup_migrations.ps1
```
