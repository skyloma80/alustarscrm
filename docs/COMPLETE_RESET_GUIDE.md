# 完全重置迁移文件 - 快速指南

## ⚡ 方案 B：完全重置（激进）

**目标：从 41 个文件减少到 1 个文件**

---

## 🚀 3步完成（5分钟）

### Step 1: 执行重置脚本（2分钟）

```powershell
# 在项目根目录运行
.\supabase\migrations\reset_migrations.ps1

# 确认提示时输入：YES
```

**脚本会自动：**
- 🗑️ 删除 01-40 所有旧迁移文件
- ✅ 保留 01_init_database.sql
- ✅ 保留文档和脚本
- 📊 显示清理统计

### Step 2: 初始化数据库（5-10分钟）

在 **Supabase SQL Editor** 中按顺序执行：

```
supabase/clean_schema/01_base_functions.sql
supabase/clean_schema/02_user_system_tables.sql
supabase/clean_schema/03_trade_config_tables.sql
supabase/clean_schema/04_customer_tables.sql
supabase/clean_schema/05_supplier_tables.sql
supabase/clean_schema/06_product_tables.sql
supabase/clean_schema/07_project_tables.sql
supabase/clean_schema/08_quotation_order_tables.sql
supabase/clean_schema/09_rfq_tables.sql
supabase/clean_schema/10_ai_agent_tables.sql
supabase/clean_schema/11_document_processing_tables.sql
```

### Step 3: 验证（2分钟）

```sql
-- 检查表数量
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_schema = 'public';
-- 应该有 45+ 张表

-- 验证 RFQ 架构
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'rfqs' AND column_name = 'items';
-- 应该返回空（无冗余字段）
```

---

## 📊 结果对比

```
清理前: 41 个迁移文件 😵
清理后: 1 个初始化文件 ✨
减少: 97% 🎯
```

---

## ✅ 优势

1. **极致简洁** - 只有1个文件
2. **快速初始化** - <10分钟完成
3. **易于理解** - 无历史包袱
4. **易于维护** - 未来从02开始

---

## 📁 重置后的结构

```
supabase/
├── clean_schema/          ⭐ 11个模块化文件
│   └── 01-11.sql
│
├── migrations/            ⚡ 只有1个
│   └── 01_init_database.sql
│
└── seeds/
```

---

## 📚 相关文档

- `supabase/migrations/RESET_PLAN.md` - 详细方案
- `supabase/migrations/README_RESET.md` - 完整指南
- `supabase/clean_schema/README.md` - 架构说明

---

## 🎯 现在就执行

```powershell
.\supabase\migrations\reset_migrations.ps1
```

**就这么简单！** 🚀
