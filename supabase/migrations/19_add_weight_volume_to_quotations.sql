-- 为quotations表添加货物重量和体积字段
-- 这些字段可以自动从产品计算，也可以手动输入

-- 添加重量和体积字段
ALTER TABLE "public"."quotations"
ADD COLUMN IF NOT EXISTS "total_weight" numeric(15,3),
ADD COLUMN IF NOT EXISTS "total_volume" numeric(15,3);

-- 添加字段注释
COMMENT ON COLUMN "public"."quotations"."total_weight" IS '货物总重量(kg)，可自动计算或手动输入';
COMMENT ON COLUMN "public"."quotations"."total_volume" IS '货物总体积(m³)，可自动计算或手动输入';
