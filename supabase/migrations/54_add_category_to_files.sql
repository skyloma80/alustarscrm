-- 添加 category 字段到 files 表
-- 用于存储文件分类（如：rfqs/RFQ-2025-00001, orders/ORD-2025-00001 等）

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
