-- =====================================================
-- Table: purchase_order_items
-- Generated: 2025-12-07 21:48:58
-- =====================================================

CREATE TABLE purchase_order_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   purchase_order_id text NOT NULL,   product_id text,   product_name text NOT NULL,   sku text,   quantity integer NOT NULL DEFAULT 1,   unit text DEFAULT 'pcs'::text,   unit_cost numeric(15,2) NOT NULL,   total numeric(15,2) NOT NULL,   notes text,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   part_number text ); 

ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id);

ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);

CREATE INDEX idx_purchase_order_items_product_id ON public.purchase_order_items USING btree (product_id);
CREATE INDEX idx_purchase_order_items_purchase_order_id ON public.purchase_order_items USING btree (purchase_order_id);
CREATE INDEX idx_purchase_order_items_sort_order ON public.purchase_order_items USING btree (purchase_order_id, sort_order);
CREATE INDEX idx_purchase_order_items_part_number ON public.purchase_order_items USING btree (part_number) WHERE (part_number IS NOT NULL);

