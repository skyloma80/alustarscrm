-- =====================================================
-- Migration: 051
-- Table: purchase_order_items
-- Dependency Level: 5
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE purchase_order_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  purchase_order_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  sku TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit TEXT DEFAULT 'pcs'::text,
  unit_cost NUMERIC(15,2) NOT NULL,
  total NUMERIC(15,2) NOT NULL,
  notes TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  part_number TEXT
);

-- Primary Key
ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);

-- Indexes
CREATE INDEX idx_purchase_order_items_product_id ON public.purchase_order_items USING btree (product_id);
CREATE INDEX idx_purchase_order_items_purchase_order_id ON public.purchase_order_items USING btree (purchase_order_id);
CREATE INDEX idx_purchase_order_items_sort_order ON public.purchase_order_items USING btree (purchase_order_id, sort_order);
CREATE INDEX idx_purchase_order_items_part_number ON public.purchase_order_items USING btree (part_number) WHERE (part_number IS NOT NULL);
