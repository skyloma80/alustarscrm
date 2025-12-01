# 数据库架构工具使用指南

## 🎯 为什么需要 complete_schema.sql？

在AluStartsCRM开发过程中，数据库结构通过多个迁移文件逐步演进：
- 单个迁移文件只包含部分修改（CREATE/ALTER）
- 同一张表可能在多个迁移文件中被修改
- 只看部分迁移文件会遗漏后续的字段添加、类型修改等

**解决方案**: `complete_schema.sql` 包含所有迁移的完整合并版本，是数据库结构的唯一真实来源。

---

## 🛠️ 可用工具

### 1. 导出完整架构 📊

```bash
# 生成/更新 complete_schema.sql
npm run schema:export
# 或
node scripts/export-complete-schema.js
```

**输出**: `supabase/complete_schema.sql` (176 KB, 4563+ 行)

**何时运行**:
- ✅ 创建新的迁移文件后
- ✅ 修改现有迁移文件后
- ✅ 开始新功能开发前（确保使用最新架构）

---

### 2. 检查架构新鲜度 🔍

```bash
# 检查 complete_schema.sql 是否需要更新
npm run schema:check
# 或
node scripts/check-schema-freshness.js
```

**功能**:
- 对比迁移文件和导出文件的修改时间
- 列出所有比 complete_schema.sql 更新的迁移文件
- 提示是否需要重新导出

**示例输出**:
```
📊 complete_schema.sql 生成时间: 2025-11-27 10:51:30

🔍 检查 29 个迁移文件...

⚠️  发现 2 个更新的迁移文件:

   [1] 28_add_attachments_to_rfqs.sql
       修改时间: 2025-11-27 11:15:20
   [2] 29_add_items_to_rfqs.sql
       修改时间: 2025-11-27 11:20:45

🔄 需要重新生成 complete_schema.sql
📝 运行命令: node scripts/export-complete-schema.js
```

---

### 3. 查看表结构 📋

```bash
# 查看所有表
npm run schema:show
# 或
node scripts/show-table-structure.js

# 查看指定表的完整结构
npm run schema:show products
# 或
node scripts/show-table-structure.js products
```

**功能**:
- 从 complete_schema.sql 提取指定表的完整定义
- 显示所有字段、类型、约束、索引、触发器
- 提供字段列表摘要

**示例输出**:
```
📊 表结构: products

================================================================================
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    sku TEXT NOT NULL UNIQUE,
    part_number TEXT,
    name TEXT NOT NULL,
    name_cn TEXT,
    description TEXT,
    ...
);

CREATE INDEX idx_products_sku ON public.products(sku);
CREATE INDEX idx_products_category ON public.products(category_id);
...
================================================================================

✅ 提取了 85 行定义

📝 字段列表 (25 个字段):

   [1] id                             TEXT
   [2] sku                            TEXT
   [3] part_number                    TEXT
   [4] name                           TEXT
   [5] name_cn                        TEXT
   [6] description                    TEXT
   [7] price_with_tax                 DECIMAL(15,
   [8] price_without_tax              DECIMAL(15,
   [9] tax_refund_rate                DECIMAL(5,
   ...
```

---

## 🔄 推荐的开发工作流

### 开始新功能开发

```bash
# 1. 检查架构是否最新
npm run schema:check

# 2. 如果不是最新，重新导出
npm run schema:export

# 3. 查看相关表结构（例如开发产品功能）
npm run schema:show products
npm run schema:show product_categories
npm run schema:show products_projects
```

### 创建新迁移后

```bash
# 1. 创建新的迁移文件
supabase migration new add_new_feature

# 2. 编写迁移 SQL
# 编辑 supabase/migrations/30_add_new_feature.sql

# 3. 应用迁移
supabase db reset

# 4. 立即更新完整架构
npm run schema:export
```

### 开发过程中

```bash
# 随时查看表结构，确保字段正确
npm run schema:show [table_name]

# 定期检查是否需要更新
npm run schema:check
```

---

## 📋 快速参考命令

| 命令 | 功能 | 何时使用 |
|------|------|----------|
| `npm run schema:export` | 导出完整架构 | 有新迁移、开始开发前 |
| `npm run schema:check` | 检查是否最新 | 开发前、定期检查 |
| `npm run schema:show` | 列出所有表 | 查找表名 |
| `npm run schema:show [table]` | 查看表结构 | 开发时确认字段 |

---

## ⚠️ 重要提示

### ✅ 正确做法
- 开发前先运行 `npm run schema:check`
- 参考 `complete_schema.sql` 确认字段名和类型
- 有新迁移后立即运行 `npm run schema:export`
- 使用 `npm run schema:show` 快速查看表结构

### ❌ 错误做法
- 只看单个迁移文件（可能遗漏后续修改）
- 猜测字段名（可能与实际不符）
- 长期不更新 complete_schema.sql
- 忽略 schema:check 的警告

---

## 💡 示例场景

### 场景 1: 开发产品相关功能

```bash
# 错误方式：只看 07_product_tables.sql
# ❌ 可能遗漏了后续迁移添加的字段（如 ai_status, ai_result 等）

# 正确方式：
npm run schema:show products
# ✅ 看到完整的表结构，包括所有迁移的累积修改
```

### 场景 2: 创建新的 RFQ 功能

```bash
# 1. 查看 RFQ 相关表
npm run schema:show rfq_records
npm run schema:show rfq_items
npm run schema:show rfq_suppliers

# 2. 确认字段名和类型后编写代码
# 例如: rfq_records 表有 issue_date, response_deadline 等字段

# 3. 避免使用错误的字段名
```

### 场景 3: 调试字段不匹配错误

```bash
# 报错: column "price" does not exist

# 1. 查看实际的表结构
npm run schema:show products

# 2. 发现应该使用 price_with_tax 和 price_without_tax
# 3. 修复代码中的字段名
```

---

## 🚀 进阶用法

### 自动化集成

在 Git hooks 中添加检查：

```bash
# .git/hooks/pre-commit
#!/bin/bash
npm run schema:check || echo "⚠️  警告: complete_schema.sql 可能需要更新"
```

### VS Code 任务

在 `.vscode/tasks.json` 中添加：

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "检查数据库架构",
      "type": "shell",
      "command": "npm run schema:check"
    },
    {
      "label": "导出数据库架构",
      "type": "shell",
      "command": "npm run schema:export"
    }
  ]
}
```

---

## 📞 常见问题

### Q: complete_schema.sql 太大了，怎么办？
A: 这是正常的，它包含了完整的数据库定义。使用 `npm run schema:show` 可以只查看特定表。

### Q: 每次开发都要运行这些命令吗？
A: 开发前运行一次 `schema:check` 即可。只有在提示需要更新时才运行 `schema:export`。

### Q: 可以直接修改 complete_schema.sql 吗？
A: **不可以**！它是自动生成的。应该修改迁移文件，然后重新导出。

### Q: 忘记运行 schema:export 会怎样？
A: complete_schema.sql 会过时，可能导致开发时参考了旧的表结构。定期运行 `schema:check` 可以避免这个问题。

---

**记住**: `complete_schema.sql` 是数据库结构的唯一真实来源！✨
