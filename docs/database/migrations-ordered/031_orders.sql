-- =====================================================
-- Migration: 031
-- Table: orders
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE orders (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_number TEXT NOT NULL,
  project_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  quotation_id TEXT,
  status TEXT DEFAULT 'Confirmed'::text,
  currency TEXT DEFAULT 'CNY'::text,
  exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  incoterm TEXT DEFAULT 'FOB'::text,
  port_of_loading TEXT,
  port_of_destination TEXT,
  shipping_method TEXT,
  payment_term TEXT DEFAULT 'T/T'::text,
  total_amount NUMERIC(15,2) NOT NULL,
  paid_amount NUMERIC(15,2) DEFAULT 0,
  cost_breakdown JSONB DEFAULT '{}'::jsonb,
  total_weight NUMERIC(10,2),
  total_volume NUMERIC(10,2),
  notes TEXT,
  created_by UUID NOT NULL,
  order_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expected_delivery_date TIMESTAMP WITH TIME ZONE,
  actual_delivery_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  business_model TEXT DEFAULT 'trading'::text
);

-- Primary Key
ALTER TABLE orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE orders ADD CONSTRAINT orders_order_number_key UNIQUE (order_number);

-- Foreign Keys
ALTER TABLE orders ADD CONSTRAINT orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE orders ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE orders ADD CONSTRAINT orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE orders ADD CONSTRAINT orders_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

-- Indexes
CREATE UNIQUE INDEX orders_order_number_key ON public.orders USING btree (order_number);
CREATE INDEX idx_orders_created_by ON public.orders USING btree (created_by);
CREATE INDEX idx_orders_customer_id ON public.orders USING btree (customer_id);
CREATE INDEX idx_orders_expected_delivery_date ON public.orders USING btree (expected_delivery_date);
CREATE INDEX idx_orders_order_date ON public.orders USING btree (order_date DESC);
CREATE INDEX idx_orders_project_id ON public.orders USING btree (project_id);
CREATE INDEX idx_orders_quotation_id ON public.orders USING btree (quotation_id);
CREATE INDEX idx_orders_status ON public.orders USING btree (status);
CREATE INDEX idx_orders_incoterm ON public.orders USING btree (incoterm);
CREATE INDEX idx_orders_payment_term ON public.orders USING btree (payment_term);

-- Comments
COMMENT ON TABLE orders IS '销售订单表，管理客户订单';
COMMENT ON COLUMN orders.status IS '订单状态：draft(草稿)、confirmed(已确认)、procurement(采购中)、ready_to_ship(待发货)、shipped(已发货)、delivered(已交付)、completed(已完成)、cancelled(已取消)';
COMMENT ON COLUMN orders.paid_amount IS '已收款金额，用于跟踪付款进度';
COMMENT ON COLUMN orders.cost_breakdown IS '费用明细，根据Incoterm动态存储不同费用项，从报价单继承，格式：{"product_cost": 1000, "domestic_freight": 50, "customs_clearance": 30, ...}';
COMMENT ON COLUMN orders.total_weight IS '订单总重量（千克），用于运费计算';
COMMENT ON COLUMN orders.total_volume IS '订单总体积（立方米），用于运费计算';
COMMENT ON COLUMN orders.incoterm IS '国际贸易术语（Incoterms 2020）：EXW/FOB/CFR/CIF/DDP等，决定费用项结构，从报价单继承';
COMMENT ON COLUMN orders.order_date IS '订单确认日期';
COMMENT ON COLUMN orders.expected_delivery_date IS '承诺交货日期';
COMMENT ON COLUMN orders.actual_delivery_date IS '实际交货日期';
COMMENT ON COLUMN orders.business_model IS '业务模式：trading(贸易型)、manufacturing(生产型)';
