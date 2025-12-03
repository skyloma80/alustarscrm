-- 为 quotation_items 表添加 SKU 和 part_number 字段
-- 与 order_items 和 purchase_order_items 保持一致

-- 添加 SKU 字段
ALTER TABLE "public"."quotation_items" ADD COLUMN IF NOT EXISTS "sku" "text";

-- 添加 part_number 字段
ALTER TABLE "public"."quotation_items" ADD COLUMN IF NOT EXISTS "part_number" "text";

-- 添加字段注释
COMMENT ON COLUMN "public"."quotation_items"."sku" IS '产品SKU - 库存单位标识';
COMMENT ON COLUMN "public"."quotation_items"."part_number" IS '产品型号 - 零件号';

-- 创建索引以加速查询
CREATE INDEX IF NOT EXISTS "idx_quotation_items_sku" ON "public"."quotation_items" ("sku");
CREATE INDEX IF NOT EXISTS "idx_quotation_items_part_number" ON "public"."quotation_items" ("part_number");

COMMENT ON INDEX "public"."idx_quotation_items_sku" IS 'SKU索引 - 用于产品查询';
COMMENT ON INDEX "public"."idx_quotation_items_part_number" IS '型号索引 - 用于产品查询';

-- 如果有关联的产品ID，尝试从产品表回填 SKU 和 part_number
UPDATE "public"."quotation_items" qi
SET 
  "sku" = p.sku,
  "part_number" = p.part_number
FROM "public"."products" p
WHERE qi.product_id = p.id 
  AND qi.product_id IS NOT NULL
  AND (qi.sku IS NULL OR qi.part_number IS NULL);
