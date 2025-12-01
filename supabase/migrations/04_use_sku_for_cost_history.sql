-- 修改产品成本历史表，使用 SKU 作为主要关联键
-- 这样即使产品未关联到产品库（无product_id），只要有SKU就能记录成本

-- 1. 添加 product_sku 字段
ALTER TABLE "public"."product_cost_history"
ADD COLUMN IF NOT EXISTS "product_sku" TEXT;

-- 2. 添加 product_name 字段（方便查询显示）
ALTER TABLE "public"."product_cost_history"
ADD COLUMN IF NOT EXISTS "product_name" TEXT;

-- 3. 将 product_id 改为可选（允许为空）
ALTER TABLE "public"."product_cost_history"
ALTER COLUMN "product_id" DROP NOT NULL;

-- 4. 删除旧的唯一索引（基于product_id）
DROP INDEX IF EXISTS "idx_product_cost_history_active_unique";

-- 5. 创建新的唯一索引（基于SKU）
-- 确保每个SKU只有一条活跃成本记录
CREATE UNIQUE INDEX "idx_product_cost_history_sku_active_unique"
ON "public"."product_cost_history" ("product_sku")
WHERE (is_active = true AND product_sku IS NOT NULL);

-- 6. 修改查询最新成本的索引（基于SKU）
DROP INDEX IF EXISTS "idx_product_cost_history_product_active";
CREATE INDEX "idx_product_cost_history_sku_active"
ON "public"."product_cost_history" ("product_sku", "is_active", "order_date" DESC)
WHERE (is_active = true);

-- 7. 添加 SKU 索引（用于历史查询）
CREATE INDEX "idx_product_cost_history_sku"
ON "public"."product_cost_history" ("product_sku");

-- 8. 添加供应商+SKU 组合索引（用于供应商成本对比）
CREATE INDEX "idx_product_cost_history_supplier_sku"
ON "public"."product_cost_history" ("supplier_id", "product_sku", "order_date" DESC);

-- 9. 添加约束注释
COMMENT ON COLUMN "public"."product_cost_history"."product_sku" IS '产品SKU，作为成本记录的主要关联键';
COMMENT ON COLUMN "public"."product_cost_history"."product_name" IS '产品名称，用于显示';
COMMENT ON COLUMN "public"."product_cost_history"."product_id" IS '产品ID，可选，用于关联产品库';

-- 10. 迁移现有数据（如果有）
-- 从 products 表获取 SKU 填充到现有记录
UPDATE "public"."product_cost_history" pch
SET 
    product_sku = p.sku,
    product_name = p.name
FROM "public"."products" p
WHERE pch.product_id = p.id
  AND pch.product_sku IS NULL;

COMMENT ON TABLE "public"."product_cost_history" IS '产品成本历史表 - 使用SKU作为主要关联键，记录每次采购的真实成本';
