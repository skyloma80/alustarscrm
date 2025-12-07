-- =====================================================
-- Migration: 036
-- Table: rfq_items
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE rfq_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  rfq_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_name_cn TEXT,
  description TEXT,
  sku TEXT,
  part_number TEXT,
  quantity INTEGER NOT NULL,
  unit TEXT DEFAULT 'PCS'::text,
  target_price NUMERIC(15,2),
  currency TEXT DEFAULT 'CNY'::text,
  required_specs JSONB,
  sort_order INTEGER DEFAULT 0,
  remarks TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);

-- Indexes
CREATE INDEX idx_rfq_items_product_id ON public.rfq_items USING btree (product_id);
CREATE INDEX idx_rfq_items_rfq_id ON public.rfq_items USING btree (rfq_id);
CREATE INDEX idx_rfq_items_sort_order ON public.rfq_items USING btree (rfq_id, sort_order);
