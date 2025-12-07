-- =====================================================
-- Migration: 043
-- Table: quotation_cost_allocations
-- Dependency Level: 4
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE quotation_cost_allocations (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_id TEXT,
  quotation_draft_id TEXT,
  quotation_item_id TEXT,
  product_id TEXT,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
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
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_draft_id_fkey FOREIGN KEY (quotation_draft_id) REFERENCES quotation_drafts (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_item_id_fkey FOREIGN KEY (quotation_item_id) REFERENCES quotation_items (id);

-- Indexes
CREATE INDEX idx_quotation_cost_allocations_draft_id ON public.quotation_cost_allocations USING btree (quotation_draft_id);
CREATE INDEX idx_quotation_cost_allocations_item_id ON public.quotation_cost_allocations USING btree (quotation_item_id);
CREATE INDEX idx_quotation_cost_allocations_quotation_id ON public.quotation_cost_allocations USING btree (quotation_id);
