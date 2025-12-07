-- =====================================================
-- Table: order_items
-- Generated: 2025-12-07 21:48:54
-- =====================================================

CREATE TABLE order_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_id text NOT NULL,   product_id text,   product_name text NOT NULL,   description text,   quantity numeric(15,3) NOT NULL,   unit text DEFAULT 'pcs'::text,   unit_price numeric(15,2) NOT NULL,   subtotal numeric(15,2) NOT NULL,   notes text,   created_at timestamp with time zone DEFAULT now(),   product_name_cn text,   sku text,   part_number text,   currency text DEFAULT 'CNY'::text,   sort_order integer DEFAULT 0,   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE order_items ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);

ALTER TABLE order_items ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE order_items ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);

CREATE INDEX idx_order_items_order_id ON public.order_items USING btree (order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items USING btree (product_id);
CREATE INDEX idx_order_items_sku ON public.order_items USING btree (sku);

