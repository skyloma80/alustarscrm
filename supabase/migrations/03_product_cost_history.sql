-- 产品成本历史表
-- 记录每次采购的真实成本，用于成本分析和智能定价

CREATE TABLE IF NOT EXISTS "public"."product_cost_history" (
    "id" TEXT DEFAULT gen_random_uuid()::TEXT NOT NULL,
    
    -- 关联信息
    "product_id" TEXT NOT NULL,
    "supplier_id" TEXT,
    "purchase_order_id" TEXT,
    "purchase_order_item_id" TEXT,
    
    -- 成本信息
    "unit_cost" NUMERIC(15,2) NOT NULL,
    "currency" TEXT DEFAULT 'CNY' NOT NULL,
    "quantity" INTEGER NOT NULL,
    "total_cost" NUMERIC(15,2) NOT NULL,
    
    -- 税费信息
    "tax_included" BOOLEAN DEFAULT true,
    "tax_rate" NUMERIC(5,2),
    "cost_without_tax" NUMERIC(15,2),
    
    -- 采购信息
    "order_date" TIMESTAMP WITH TIME ZONE NOT NULL,
    "incoterm" TEXT,
    "lead_time_days" INTEGER,
    
    -- 状态和元数据
    "is_active" BOOLEAN DEFAULT true,
    "notes" TEXT,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    
    CONSTRAINT "product_cost_history_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "product_cost_history_product_id_fkey" 
        FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE,
    CONSTRAINT "product_cost_history_supplier_id_fkey" 
        FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL,
    CONSTRAINT "product_cost_history_purchase_order_id_fkey" 
        FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id") ON DELETE SET NULL,
    CONSTRAINT "product_cost_history_unit_cost_check" 
        CHECK (unit_cost >= 0),
    CONSTRAINT "product_cost_history_quantity_check" 
        CHECK (quantity > 0)
);

-- 索引优化（支持高效查询）
-- 1. 查询产品的最新成本（最常用）
CREATE INDEX "idx_product_cost_history_product_active" 
ON "product_cost_history"("product_id", "is_active", "order_date" DESC);

-- 2. 按供应商查询成本
CREATE INDEX "idx_product_cost_history_supplier_product" 
ON "product_cost_history"("supplier_id", "product_id");

-- 3. 按订单日期查询（时间序列分析）
CREATE INDEX "idx_product_cost_history_order_date" 
ON "product_cost_history"("order_date" DESC);

-- 4. 按采购订单查询
CREATE INDEX "idx_product_cost_history_purchase_order" 
ON "product_cost_history"("purchase_order_id");

-- 表和字段注释
COMMENT ON TABLE "public"."product_cost_history" IS 
'产品成本历史表 - 记录每次采购的真实成本，支持成本分析、趋势追踪和智能定价';

COMMENT ON COLUMN "public"."product_cost_history"."product_id" IS 
'关联的产品ID';

COMMENT ON COLUMN "public"."product_cost_history"."supplier_id" IS 
'供应商ID，用于供应商价格对比';

COMMENT ON COLUMN "public"."product_cost_history"."purchase_order_id" IS 
'关联的采购订单ID';

COMMENT ON COLUMN "public"."product_cost_history"."unit_cost" IS 
'单位成本（真实采购价格）';

COMMENT ON COLUMN "public"."product_cost_history"."total_cost" IS 
'总成本 = unit_cost * quantity';

COMMENT ON COLUMN "public"."product_cost_history"."is_active" IS 
'是否为当前有效成本（每个产品只有一条is_active=true的记录）';

COMMENT ON COLUMN "public"."product_cost_history"."order_date" IS 
'采购订单日期，用于时间序列分析';

COMMENT ON COLUMN "public"."product_cost_history"."lead_time_days" IS 
'交货周期（天数）';

-- 确保每个产品只有一条活跃成本记录的唯一索引
CREATE UNIQUE INDEX "idx_product_cost_history_active_unique" 
ON "product_cost_history"("product_id") 
WHERE "is_active" = true;

-- 授权
ALTER TABLE "public"."product_cost_history" ENABLE ROW LEVEL SECURITY;

-- RLS 策略（根据需要调整）
CREATE POLICY "Enable read access for authenticated users" ON "public"."product_cost_history"
    FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert for authenticated users" ON "public"."product_cost_history"
    FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users" ON "public"."product_cost_history"
    FOR UPDATE
    USING (auth.role() = 'authenticated');
