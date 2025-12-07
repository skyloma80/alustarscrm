-- =====================================================
-- Migration: 015
-- Table: product_categories
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE product_categories (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  name TEXT NOT NULL,
  name_cn TEXT,
  description TEXT,
  parent_id TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE product_categories ADD CONSTRAINT product_categories_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE product_categories ADD CONSTRAINT product_categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES product_categories (id);

-- Indexes
CREATE INDEX idx_product_categories_is_active ON public.product_categories USING btree (is_active);
CREATE INDEX idx_product_categories_parent_id ON public.product_categories USING btree (parent_id);
CREATE INDEX idx_product_categories_sort_order ON public.product_categories USING btree (sort_order);
