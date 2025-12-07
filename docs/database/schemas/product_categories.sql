-- =====================================================
-- Table: product_categories
-- Generated: 2025-12-07 21:48:56
-- =====================================================

CREATE TABLE product_categories (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   name text NOT NULL,   name_cn text,   description text,   parent_id text,   sort_order integer DEFAULT 0,   is_active boolean DEFAULT true,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE product_categories ADD CONSTRAINT product_categories_pkey PRIMARY KEY (id);

ALTER TABLE product_categories ADD CONSTRAINT product_categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES product_categories (id);

CREATE INDEX idx_product_categories_is_active ON public.product_categories USING btree (is_active);
CREATE INDEX idx_product_categories_parent_id ON public.product_categories USING btree (parent_id);
CREATE INDEX idx_product_categories_sort_order ON public.product_categories USING btree (sort_order);

