-- =====================================================
-- Migration: 045
-- Table: rfq_quotation_items
-- Dependency Level: 4
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE rfq_quotation_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  sku TEXT,
  part_number TEXT,
  product_description TEXT,
  specifications TEXT,
  quantity INTEGER NOT NULL,
  unit TEXT DEFAULT 'pcs'::text,
  unit_price NUMERIC(15,2) NOT NULL,
  total_price NUMERIC(15,2) NOT NULL,
  moq INTEGER,
  lead_time_days INTEGER,
  origin_country TEXT,
  is_selected BOOLEAN DEFAULT false,
  selection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_rfq_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES rfq_quotations (id);

-- Indexes
CREATE INDEX idx_rfq_quotation_items_product_id ON public.rfq_quotation_items USING btree (product_id);
CREATE INDEX idx_rfq_quotation_items_quotation_id ON public.rfq_quotation_items USING btree (quotation_id);
CREATE INDEX idx_rfq_quotation_items_selected ON public.rfq_quotation_items USING btree (is_selected) WHERE (is_selected = true);
