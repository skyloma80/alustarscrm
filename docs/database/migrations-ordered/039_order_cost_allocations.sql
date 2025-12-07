-- =====================================================
-- Migration: 039
-- Table: order_cost_allocations
-- Dependency Level: 4
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE order_cost_allocations (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_id TEXT NOT NULL,
  quotation_id TEXT,
  order_item_id TEXT,
  product_id TEXT,
  product_name TEXT NOT NULL,
  sku TEXT,
  part_number TEXT,
  quantity NUMERIC(15,3) NOT NULL,
  product_cost NUMERIC(15,2) NOT NULL,
  domestic_transport_allocated NUMERIC(15,2) DEFAULT 0,
  customs_clearance_allocated NUMERIC(15,2) DEFAULT 0,
  port_charges_allocated NUMERIC(15,2) DEFAULT 0,
  inspection_allocated NUMERIC(15,2) DEFAULT 0,
  international_freight_allocated NUMERIC(15,2) DEFAULT 0,
  insurance_allocated NUMERIC(15,2) DEFAULT 0,
  import_duty_allocated NUMERIC(15,2) DEFAULT 0,
  destination_clearance_allocated NUMERIC(15,2) DEFAULT 0,
  destination_transport_allocated NUMERIC(15,2) DEFAULT 0,
  allocation_method TEXT,
  allocation_ratio NUMERIC(10,6),
  total_cost_per_unit NUMERIC(15,2),
  selling_price_per_unit NUMERIC(15,2),
  profit_margin NUMERIC(5,2),
  currency TEXT DEFAULT 'CNY'::text,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE order_cost_allocations ADD CONSTRAINT order_cost_allocations_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE order_cost_allocations ADD CONSTRAINT order_cost_allocations_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

-- Indexes
CREATE INDEX idx_order_cost_allocations_order_id ON public.order_cost_allocations USING btree (order_id);
CREATE INDEX idx_order_cost_allocations_quotation_id ON public.order_cost_allocations USING btree (quotation_id);
CREATE INDEX idx_order_cost_allocations_product_id ON public.order_cost_allocations USING btree (product_id);
CREATE INDEX idx_order_cost_allocations_sku ON public.order_cost_allocations USING btree (sku);
