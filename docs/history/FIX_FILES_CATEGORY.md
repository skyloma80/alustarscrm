# 🔧 修复 files.category 字段缺失问题

## 问题描述

```
ERROR: column files.category does not exist (42703)
```

**原因**：`files` 表缺少 `category` 字段，该字段用于组织文件的层次结构（如：`rfqs/RFQ-2025-00001`, `orders/ORD-2025-00001/payment_receipts`）

---

## 解决方案

### 方式1：执行新的迁移（推荐）

已创建迁移文件：`supabase/migrations/54_add_category_to_files.sql`

```bash
# 在 Supabase Dashboard 的 SQL Editor 中执行迁移
# 或者使用命令行
supabase db reset
```

### 方式2：手动在 SQL Editor 中执行

```sql
-- 添加 category 列
ALTER TABLE "public"."files" 
ADD COLUMN IF NOT EXISTS "category" TEXT;

-- 添加注释
COMMENT ON COLUMN "public"."files"."category" IS '文件分类路径，用于组织文件层次结构（如：rfqs/RFQ-2025-00001, orders/ORD-2025-00001/payment_receipts）';

-- 为现有数据设置默认值
UPDATE "public"."files" 
SET "category" = 'general'
WHERE "category" IS NULL;

-- 添加索引以提升查询性能
CREATE INDEX IF NOT EXISTS "idx_files_category" ON "public"."files" ("category");
CREATE INDEX IF NOT EXISTS "idx_files_scope_category" ON "public"."files" ("scope", "category");
```

---

## category 字段说明

### 用途
- 存储文件的分类路径
- 支持多级层次结构
- 便于组织和查询文件

### 示例值

| 文件类型 | category 值 |
|---------|------------|
| 产品图片 | `photo` |
| 产品图纸 | `drawing` |
| RFQ 报价 | `rfqs/RFQ-2025-00001` |
| 订单 PI | `pi` |
| 收款凭证 | `payment_receipts` |
| 项目文件 | `orders/ORD-2025-00001` |

### 文件路径组成

```
{客户名}/{项目名}/{category}/{文件名}

例如：
EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/quotation.pdf
EEG/Industrial_Machinery_Import_Deal/orders/ORD-2025-00001/payment_receipts/receipt.png
```

---

## 验证修复

### 1. 检查字段是否添加成功

```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'files' 
  AND column_name = 'category';
```

**期望输出**：
```
column_name | data_type
------------|----------
category    | text
```

### 2. 检查索引是否创建成功

```sql
SELECT indexname 
FROM pg_indexes 
WHERE tablename = 'files' 
  AND indexname LIKE '%category%';
```

**期望输出**：
```
indexname
-------------------------
idx_files_category
idx_files_scope_category
```

### 3. 测试文档管理功能

1. 访问订单详情页
2. 切换到"文档管理" Tab
3. 检查是否正常显示文档要求
4. 尝试上传文档
5. 推进订单状态

---

## 影响范围

### ✅ 修复后功能恢复正常

1. **文档管理 Tab** - 显示文档要求和上传文件
2. **订单状态推进** - 文档完整性检查
3. **文件上传** - 正确保存文件分类
4. **网盘导航** - 按分类组织文件

### 🔍 相关文件

- `lib/utils/file-paths.ts` - 文件路径生成逻辑
- `app/api/orders/[id]/documents/check/route.ts` - 文档检查 API
- `app/api/orders/[id]/documents/requirements/route.ts` - 文档要求 API
- `components/orders/document-manager-tab.tsx` - 文档管理组件

---

## 常见问题

### Q: 为什么会缺少这个字段？

A: 初始的 schema 设计中没有包含这个字段，后续开发中才添加到代码逻辑中，但忘记更新数据库迁移。

### Q: 现有的文件会受影响吗？

A: 不会。迁移脚本会将现有文件的 `category` 设置为 `'general'`，不会丢失数据。

### Q: 需要重新上传文件吗？

A: 不需要。现有文件会被自动迁移。

---

## 执行步骤

### 推荐流程

```bash
# 1. 打开 Supabase Studio
http://localhost:54323

# 2. 进入 SQL Editor

# 3. 复制并执行 54_add_category_to_files.sql 的内容

# 4. 验证修复
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'files' AND column_name = 'category';

# 5. 刷新页面，重新测试订单功能
```

---

**状态**: ⚠️ 需要立即执行  
**优先级**: ⭐⭐⭐⭐⭐ 紧急  
**预计时间**: 1 分钟
