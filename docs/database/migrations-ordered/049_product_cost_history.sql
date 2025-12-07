-- =====================================================
-- Migration: 049
-- Table: product_cost_history
-- Dependency Level: 5
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE product_cost_history (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  product_id TEXT,
  supplier_id TEXT,
  purchase_order_id TEXT,
  purchase_order_item_id TEXT,
  unit_cost NUMERIC(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY'::text,
  quantity INTEGER NOT NULL,
  total_cost NUMERIC(15,2) NOT NULL,
  tax_included BOOLEAN DEFAULT true,
  tax_rate NUMERIC(5,2),
  cost_without_tax NUMERIC(15,2),
  order_date TIMESTAMP WITH TIME ZONE NOT NULL,
  incoterm TEXT,
  lead_time_days INTEGER,
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  product_sku TEXT,
  product_name TEXT
);

-- Primary Key
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_product_cost_history_supplier_product ON public.product_cost_history USING btree (supplier_id, product_id);
CREATE INDEX idx_product_cost_history_order_date ON public.product_cost_history USING btree (order_date DESC);
CREATE INDEX idx_product_cost_history_purchase_order ON public.product_cost_history USING btree (purchase_order_id);
CREATE UNIQUE INDEX idx_product_cost_history_sku_active_unique ON public.product_cost_history USING btree (product_sku) WHERE ((is_active = true) AND (product_sku IS NOT NULL));
CREATE INDEX idx_product_cost_history_sku_active ON public.product_cost_history USING btree (product_sku, is_active, order_date DESC) WHERE (is_active = true);
CREATE INDEX idx_product_cost_history_sku ON public.product_cost_history USING btree (product_sku);
CREATE INDEX idx_product_cost_history_supplier_sku ON public.product_cost_history USING btree (supplier_id, product_sku, order_date DESC);
