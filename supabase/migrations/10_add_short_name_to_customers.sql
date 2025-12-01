-- 为客户和供应商表添加公司简称字段
-- Migration: Add short_name field to customers and suppliers tables

-- 添加 short_name 字段到 customers 表
ALTER TABLE "public"."customers"
ADD COLUMN IF NOT EXISTS "short_name" text;

-- 添加注释
COMMENT ON COLUMN "public"."customers"."short_name" IS '公司简称，用于日常显示和沟通';

-- 为 short_name 创建索引以提升搜索性能
CREATE INDEX IF NOT EXISTS "idx_customers_short_name" ON "public"."customers" USING btree ("short_name");

-- 添加 short_name 字段到 suppliers 表
ALTER TABLE "public"."suppliers"
ADD COLUMN IF NOT EXISTS "short_name" text;

-- 添加注释
COMMENT ON COLUMN "public"."suppliers"."short_name" IS '公司简称，用于日常显示和沟通';

-- 为 short_name 创建索引以提升搜索性能
CREATE INDEX IF NOT EXISTS "idx_suppliers_short_name" ON "public"."suppliers" USING btree ("short_name");

-- 示例：如果需要从现有数据生成简称（可选）
-- UPDATE "public"."customers" 
-- SET "short_name" = 
--   CASE 
--     WHEN LENGTH("name") > 30 THEN LEFT("name", 30)
--     ELSE "name"
--   END
-- WHERE "short_name" IS NULL;

-- UPDATE "public"."suppliers" 
-- SET "short_name" = 
--   CASE 
--     WHEN LENGTH("name") > 30 THEN LEFT("name", 30)
--     ELSE "name"
--   END
-- WHERE "short_name" IS NULL;
