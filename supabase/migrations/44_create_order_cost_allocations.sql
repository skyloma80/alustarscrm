-- 创建订单成本分摊表（对应报价单的 quotation_cost_allocations）
-- 用于存储订单的贸易条款费用明细

CREATE TABLE IF NOT EXISTS "public"."order_cost_allocations" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "order_id" "text" NOT NULL,
    "quotation_id" "text",
    "order_item_id" "text",
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "sku" "text",
    "part_number" "text",
    "quantity" numeric(15,3) NOT NULL,
    "product_cost" numeric(15,2) NOT NULL,
    "domestic_transport_allocated" numeric(15,2) DEFAULT 0,
    "customs_clearance_allocated" numeric(15,2) DEFAULT 0,
    "port_charges_allocated" numeric(15,2) DEFAULT 0,
    "inspection_allocated" numeric(15,2) DEFAULT 0,
    "international_freight_allocated" numeric(15,2) DEFAULT 0,
    "insurance_allocated" numeric(15,2) DEFAULT 0,
    "import_duty_allocated" numeric(15,2) DEFAULT 0,
    "destination_clearance_allocated" numeric(15,2) DEFAULT 0,
    "destination_transport_allocated" numeric(15,2) DEFAULT 0,
    "allocation_method" "text",
    "allocation_ratio" numeric(10,6),
    "total_cost_per_unit" numeric(15,2),
    "selling_price_per_unit" numeric(15,2),
    "profit_margin" numeric(5,2),
    "currency" "text" DEFAULT 'CNY'::"text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "order_cost_allocations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "order_cost_allocations_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders" ("id") ON DELETE CASCADE,
    CONSTRAINT "order_cost_allocations_allocation_method_check" CHECK (("allocation_method" = ANY (ARRAY['by_quantity'::"text", 'by_weight'::"text", 'by_volume'::"text", 'by_value'::"text"])))
);

-- 设置表所有者
ALTER TABLE "public"."order_cost_allocations" OWNER TO "postgres";

-- 添加注释
COMMENT ON TABLE "public"."order_cost_allocations" IS '订单成本分摊表，记录贸易条款费用明细';
COMMENT ON COLUMN "public"."order_cost_allocations"."order_id" IS '关联的订单ID';
COMMENT ON COLUMN "public"."order_cost_allocations"."quotation_id" IS '源报价单ID（用于追溯）';
COMMENT ON COLUMN "public"."order_cost_allocations"."product_cost" IS '产品采购成本';
COMMENT ON COLUMN "public"."order_cost_allocations"."domestic_transport_allocated" IS '国内运输费分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."customs_clearance_allocated" IS '出口报关费分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."port_charges_allocated" IS '港口费用分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."inspection_allocated" IS '商检费分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."international_freight_allocated" IS '国际运费分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."insurance_allocated" IS '保险费分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."import_duty_allocated" IS '进口关税分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."destination_clearance_allocated" IS '目的港清关费分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."destination_transport_allocated" IS '目的港运输费分摊';
COMMENT ON COLUMN "public"."order_cost_allocations"."allocation_method" IS '成本分摊方法：by_quantity(按数量)、by_weight(按重量)、by_volume(按体积)、by_value(按金额)';
COMMENT ON COLUMN "public"."order_cost_allocations"."allocation_ratio" IS '分摊比例';
COMMENT ON COLUMN "public"."order_cost_allocations"."total_cost_per_unit" IS '单位总成本';
COMMENT ON COLUMN "public"."order_cost_allocations"."selling_price_per_unit" IS '单位销售价';
COMMENT ON COLUMN "public"."order_cost_allocations"."profit_margin" IS '利润率百分比';

-- 创建索引
CREATE INDEX IF NOT EXISTS "idx_order_cost_allocations_order_id" ON "public"."order_cost_allocations" ("order_id");
CREATE INDEX IF NOT EXISTS "idx_order_cost_allocations_quotation_id" ON "public"."order_cost_allocations" ("quotation_id");
CREATE INDEX IF NOT EXISTS "idx_order_cost_allocations_product_id" ON "public"."order_cost_allocations" ("product_id");
CREATE INDEX IF NOT EXISTS "idx_order_cost_allocations_sku" ON "public"."order_cost_allocations" ("sku");

-- 添加触发器：自动更新 updated_at
CREATE TRIGGER "update_order_cost_allocations_updated_at" 
    BEFORE UPDATE ON "public"."order_cost_allocations" 
    FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();

-- 启用 RLS (Row Level Security)
ALTER TABLE "public"."order_cost_allocations" ENABLE ROW LEVEL SECURITY;

-- RLS 策略：允许认证用户查看
CREATE POLICY "order_cost_allocations_select_policy" ON "public"."order_cost_allocations"
    FOR SELECT
    TO authenticated
    USING (true);

-- RLS 策略：允许认证用户插入
CREATE POLICY "order_cost_allocations_insert_policy" ON "public"."order_cost_allocations"
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- RLS 策略：允许认证用户更新
CREATE POLICY "order_cost_allocations_update_policy" ON "public"."order_cost_allocations"
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- RLS 策略：允许认证用户删除
CREATE POLICY "order_cost_allocations_delete_policy" ON "public"."order_cost_allocations"
    FOR DELETE
    TO authenticated
    USING (true);

COMMENT ON POLICY "order_cost_allocations_select_policy" ON "public"."order_cost_allocations" IS 'RLS策略：允许所有认证用户查看成本分摊';
COMMENT ON POLICY "order_cost_allocations_insert_policy" ON "public"."order_cost_allocations" IS 'RLS策略：允许所有认证用户创建成本分摊';
COMMENT ON POLICY "order_cost_allocations_update_policy" ON "public"."order_cost_allocations" IS 'RLS策略：允许所有认证用户更新成本分摊';
COMMENT ON POLICY "order_cost_allocations_delete_policy" ON "public"."order_cost_allocations" IS 'RLS策略：允许所有认证用户删除成本分摊';
