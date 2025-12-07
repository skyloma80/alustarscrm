-- =====================================================
-- Table: products
-- Generated: 2025-12-07 21:48:57
-- =====================================================

CREATE TABLE products (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   sku text NOT NULL,   part_number text,   name text NOT NULL,   name_cn text,   description text,   description_cn text,   category_id text,   project_id text,   supplier_id text,   specs jsonb,   unit text DEFAULT 'pcs'::text,   moq integer DEFAULT 1,   price_with_tax numeric(15,2),   price_without_tax numeric(15,2),   tax_refund_rate numeric(5,2),   currency text DEFAULT 'CNY'::text,   packaging_info text,   weight numeric(15,3),   volume numeric(15,3),   images ARRAY DEFAULT '{}'::text[],   attachments ARRAY DEFAULT '{}'::text[],   hs_code text,   tags ARRAY DEFAULT '{}'::text[],   status text DEFAULT 'Active'::text,   notes text,   ai_status text DEFAULT 'none'::text,   ai_result jsonb DEFAULT '{}'::jsonb,   excel_sheets jsonb DEFAULT '{}'::jsonb,   excel_rows integer,   excel_columns integer,   excel_has_headers boolean,   extraction_metadata jsonb DEFAULT '{}'::jsonb,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE products ADD CONSTRAINT products_pkey PRIMARY KEY (id);

ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);

ALTER TABLE products ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES product_categories (id);
ALTER TABLE products ADD CONSTRAINT products_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE products ADD CONSTRAINT products_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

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

