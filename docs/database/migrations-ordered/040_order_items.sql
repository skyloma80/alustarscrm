-- =====================================================
-- Migration: 040
-- Table: order_items
-- Dependency Level: 4
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE order_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  description TEXT,
  quantity NUMERIC(15,3) NOT NULL,
  unit TEXT DEFAULT 'pcs'::text,
  unit_price NUMERIC(15,2) NOT NULL,
  subtotal NUMERIC(15,2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  product_name_cn TEXT,
  sku TEXT,
  part_number TEXT,
  currency TEXT DEFAULT 'CNY'::text,
  sort_order INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE order_items ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE order_items ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE order_items ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);

-- Indexes
CREATE INDEX idx_order_items_order_id ON public.order_items USING btree (order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items USING btree (product_id);
CREATE INDEX idx_order_items_sku ON public.order_items USING btree (sku);
