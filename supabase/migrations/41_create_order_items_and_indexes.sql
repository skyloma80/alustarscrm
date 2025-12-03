-- 销售订单模块 - 数据库迁移
-- 完善 order_items 表结构、添加约束和索引

-- =====================================================
-- 1. 为 orders 表添加状态约束
-- =====================================================
ALTER TABLE "public"."orders" DROP CONSTRAINT IF EXISTS "orders_status_check";
ALTER TABLE "public"."orders" ADD CONSTRAINT "orders_status_check" CHECK (
    "status" IN ('draft', 'confirmed', 'in_production', 'ready_to_ship', 'shipped', 'delivered', 'completed', 'cancelled')
);

-- 更新现有数据的状态为小写格式（如果存在旧数据）
UPDATE "public"."orders" SET "status" = LOWER("status") WHERE "status" IS NOT NULL;

COMMENT ON CONSTRAINT "orders_status_check" ON "public"."orders" IS '订单状态约束：限制为预定义的8种状态值（小写+下划线）';

-- =====================================================
-- 2. 完善 order_items 表结构
-- =====================================================

-- 添加缺失的字段
ALTER TABLE "public"."order_items" ADD COLUMN IF NOT EXISTS "product_name_cn" "text";
ALTER TABLE "public"."order_items" ADD COLUMN IF NOT EXISTS "sku" "text";
ALTER TABLE "public"."order_items" ADD COLUMN IF NOT EXISTS "part_number" "text";
ALTER TABLE "public"."order_items" ADD COLUMN IF NOT EXISTS "currency" "text" DEFAULT 'CNY'::"text";
ALTER TABLE "public"."order_items" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0;
ALTER TABLE "public"."order_items" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT "now"();

-- 重命名 total_price 为 subtotal（如果存在）
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'order_items' 
        AND column_name = 'total_price'
    ) THEN
        ALTER TABLE "public"."order_items" RENAME COLUMN "total_price" TO "subtotal";
    END IF;
END $$;

-- 修改 quantity 类型为支持小数
ALTER TABLE "public"."order_items" ALTER COLUMN "quantity" TYPE numeric(15,3);

-- 添加字段注释
COMMENT ON COLUMN "public"."order_items"."product_name_cn" IS '产品中文名称';
COMMENT ON COLUMN "public"."order_items"."sku" IS '产品SKU';
COMMENT ON COLUMN "public"."order_items"."part_number" IS '产品型号';
COMMENT ON COLUMN "public"."order_items"."currency" IS '币种';
COMMENT ON COLUMN "public"."order_items"."sort_order" IS '排序顺序';
COMMENT ON COLUMN "public"."order_items"."subtotal" IS '小计金额（quantity × unit_price）';

-- =====================================================
-- 3. 为 orders 表创建额外索引
-- =====================================================
CREATE INDEX IF NOT EXISTS "idx_orders_incoterm" ON "public"."orders" ("incoterm");
CREATE INDEX IF NOT EXISTS "idx_orders_payment_term" ON "public"."orders" ("payment_term");

COMMENT ON INDEX "public"."idx_orders_incoterm" IS '贸易条款索引 - 用于筛选和统计';
COMMENT ON INDEX "public"."idx_orders_payment_term" IS '付款条款索引 - 用于筛选和统计';

-- =====================================================
-- 4. 为 order_items 表创建索引（避免重复创建）
-- =====================================================
CREATE INDEX IF NOT EXISTS "idx_order_items_sku" ON "public"."order_items" ("sku");

COMMENT ON INDEX "public"."idx_order_items_sku" IS 'SKU索引 - 产品查询和统计';

-- =====================================================
-- 5. 添加触发器：自动更新 updated_at
-- =====================================================
CREATE TRIGGER "update_order_items_updated_at" 
    BEFORE UPDATE ON "public"."order_items" 
    FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();

COMMENT ON TRIGGER "update_order_items_updated_at" ON "public"."order_items" IS '自动更新 updated_at 时间戳';

-- =====================================================
-- 6. 启用 RLS (Row Level Security)
-- =====================================================
ALTER TABLE "public"."order_items" ENABLE ROW LEVEL SECURITY;

-- 允许认证用户查看所有订单明细
CREATE POLICY "order_items_select_policy" ON "public"."order_items"
    FOR SELECT
    TO authenticated
    USING (true);

-- 允许认证用户插入订单明细
CREATE POLICY "order_items_insert_policy" ON "public"."order_items"
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- 允许认证用户更新订单明细
CREATE POLICY "order_items_update_policy" ON "public"."order_items"
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- 允许认证用户删除订单明细
CREATE POLICY "order_items_delete_policy" ON "public"."order_items"
    FOR DELETE
    TO authenticated
    USING (true);

COMMENT ON POLICY "order_items_select_policy" ON "public"."order_items" IS 'RLS策略：允许所有认证用户查看订单明细';
COMMENT ON POLICY "order_items_insert_policy" ON "public"."order_items" IS 'RLS策略：允许所有认证用户创建订单明细';
COMMENT ON POLICY "order_items_update_policy" ON "public"."order_items" IS 'RLS策略：允许所有认证用户更新订单明细';
COMMENT ON POLICY "order_items_delete_policy" ON "public"."order_items" IS 'RLS策略：允许所有认证用户删除订单明细';
