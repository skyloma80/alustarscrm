-- =====================================================
-- Migration: 027
-- Table: products
-- Dependency Level: 2
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE products (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  sku TEXT NOT NULL,
  part_number TEXT,
  name TEXT NOT NULL,
  name_cn TEXT,
  description TEXT,
  description_cn TEXT,
  category_id TEXT,
  project_id TEXT,
  supplier_id TEXT,
  specs JSONB,
  unit TEXT DEFAULT 'pcs'::text,
  moq INTEGER DEFAULT 1,
  price_with_tax NUMERIC(15,2),
  price_without_tax NUMERIC(15,2),
  tax_refund_rate NUMERIC(5,2),
  currency TEXT DEFAULT 'CNY'::text,
  packaging_info TEXT,
  weight NUMERIC(15,3),
  volume NUMERIC(15,3),
  images TEXT[] DEFAULT '{}'::text[],
  attachments TEXT[] DEFAULT '{}'::text[],
  hs_code TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  status TEXT DEFAULT 'Active'::text,
  notes TEXT,
  ai_status TEXT DEFAULT 'none'::text,
  ai_result JSONB DEFAULT '{}'::jsonb,
  excel_sheets JSONB DEFAULT '{}'::jsonb,
  excel_rows INTEGER,
  excel_columns INTEGER,
  excel_has_headers BOOLEAN,
  extraction_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID
);

-- Primary Key
ALTER TABLE products ADD CONSTRAINT products_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);

-- Foreign Keys
ALTER TABLE products ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES product_categories (id);
ALTER TABLE products ADD CONSTRAINT products_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE products ADD CONSTRAINT products_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);
ALTER TABLE products ADD CONSTRAINT products_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX products_sku_key ON public.products USING btree (sku);
CREATE INDEX idx_products_ai_result ON public.products USING gin (ai_result);
CREATE INDEX idx_products_ai_status ON public.products USING btree (ai_status);
CREATE INDEX idx_products_category_id ON public.products USING btree (category_id);
CREATE INDEX idx_products_created_at ON public.products USING btree (created_at DESC);
CREATE INDEX idx_products_excel_sheets ON public.products USING gin (excel_sheets);
CREATE INDEX idx_products_extraction_metadata ON public.products USING gin (extraction_metadata);
CREATE INDEX idx_products_hs_code ON public.products USING btree (hs_code);
CREATE INDEX idx_products_project_id ON public.products USING btree (project_id);
CREATE INDEX idx_products_sku ON public.products USING btree (sku);
CREATE INDEX idx_products_specs ON public.products USING gin (specs);
CREATE INDEX idx_products_status ON public.products USING btree (status);
CREATE INDEX idx_products_supplier_id ON public.products USING btree (supplier_id);
CREATE INDEX idx_products_created_by ON public.products USING btree (created_by);
