-- =====================================================
-- Migration: 034
-- Table: quotation_items
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE quotation_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_name_cn TEXT,
  description TEXT,
  specs JSONB,
  quantity INTEGER NOT NULL,
  unit TEXT DEFAULT 'pcs'::text,
  unit_price NUMERIC(15,2) NOT NULL,
  total_price NUMERIC(15,2) NOT NULL,
  notes TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ai_recommended BOOLEAN DEFAULT false,
  ai_confidence NUMERIC(5,2),
  ai_reasoning TEXT,
  cost_info JSONB DEFAULT '{}'::jsonb,
  profit_margin NUMERIC(5,2),
  price_strategy TEXT,
  sku TEXT,
  part_number TEXT
);

-- Primary Key
ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

-- Indexes
CREATE INDEX idx_quotation_items_ai_recommended ON public.quotation_items USING btree (ai_recommended) WHERE (ai_recommended = true);
CREATE INDEX idx_quotation_items_price_strategy ON public.quotation_items USING btree (price_strategy);
CREATE INDEX idx_quotation_items_product_id ON public.quotation_items USING btree (product_id);
CREATE INDEX idx_quotation_items_quotation_id ON public.quotation_items USING btree (quotation_id);
CREATE INDEX idx_quotation_items_sort_order ON public.quotation_items USING btree (quotation_id, sort_order);
CREATE INDEX idx_quotation_items_sku ON public.quotation_items USING btree (sku);
CREATE INDEX idx_quotation_items_part_number ON public.quotation_items USING btree (part_number);
