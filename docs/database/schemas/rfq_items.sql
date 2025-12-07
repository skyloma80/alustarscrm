-- =====================================================
-- Table: rfq_items
-- Generated: 2025-12-07 21:49:03
-- =====================================================

CREATE TABLE rfq_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   rfq_id text NOT NULL,   product_id text,   product_name text NOT NULL,   product_name_cn text,   description text,   sku text,   part_number text,   quantity integer NOT NULL,   unit text DEFAULT 'PCS'::text,   target_price numeric(15,2),   currency text DEFAULT 'CNY'::text,   required_specs jsonb,   sort_order integer DEFAULT 0,   remarks text,   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_pkey PRIMARY KEY (id);

ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);

CREATE INDEX idx_rfq_items_product_id ON public.rfq_items USING btree (product_id);
CREATE INDEX idx_rfq_items_rfq_id ON public.rfq_items USING btree (rfq_id);
CREATE INDEX idx_rfq_items_sort_order ON public.rfq_items USING btree (rfq_id, sort_order);

