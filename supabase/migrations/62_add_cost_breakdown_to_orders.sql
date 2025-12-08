-- 为订单添加费用明细字段（与报价单保持一致）
-- 支持从报价单转订单时保留Incoterm费用明细

-- 1. 添加费用明细字段（JSONB格式）
ALTER TABLE "public"."orders"
ADD COLUMN IF NOT EXISTS "cost_breakdown" JSONB DEFAULT '{}';

-- 2. 添加费用明细注释
COMMENT ON COLUMN "public"."orders"."cost_breakdown" IS '费用明细，根据Incoterm动态存储不同费用项，从报价单继承，格式：{"product_cost": 1000, "domestic_freight": 50, "customs_clearance": 30, ...}';

-- 3. 添加Incoterm注释（增强说明）
COMMENT ON COLUMN "public"."orders"."incoterm" IS '国际贸易术语（Incoterms 2020）：EXW/FOB/CFR/CIF/DDP等，决定费用项结构，从报价单继承';

-- 4. 添加总重量和总体积字段（用于物流计算）
ALTER TABLE "public"."orders"
ADD COLUMN IF NOT EXISTS "total_weight" NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS "total_volume" NUMERIC(10,2);

-- 5. 添加字段注释
COMMENT ON COLUMN "public"."orders"."total_weight" IS '订单总重量（千克），用于运费计算';
COMMENT ON COLUMN "public"."orders"."total_volume" IS '订单总体积（立方米），用于运费计算';
