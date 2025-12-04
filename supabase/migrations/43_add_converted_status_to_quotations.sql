-- 为报价单添加"已转订单"状态
-- 修改 quotations 表的 status 约束

-- 先删除现有的约束（如果存在）
ALTER TABLE "public"."quotations" DROP CONSTRAINT IF EXISTS "quotations_status_check";

-- 添加新的状态约束，包含 'converted' 状态
ALTER TABLE "public"."quotations" ADD CONSTRAINT "quotations_status_check" CHECK (
    "status" IN ('draft', 'sent', 'accepted', 'rejected', 'expired', 'converted')
);

-- 更新注释
COMMENT ON COLUMN "public"."quotations"."status" IS '报价状态：draft(草稿)、sent(已发送)、accepted(已接受)、rejected(已拒绝)、expired(已过期)、converted(已转订单)';

-- 为状态创建索引（如果不存在）
CREATE INDEX IF NOT EXISTS "idx_quotations_status" ON "public"."quotations" ("status");
