-- =====================================================
-- Table: product_cost_history
-- Generated: 2025-12-07 21:48:57
-- =====================================================

CREATE TABLE product_cost_history (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   product_id text,   supplier_id text,   purchase_order_id text,   purchase_order_item_id text,   unit_cost numeric(15,2) NOT NULL,   currency text NOT NULL DEFAULT 'CNY'::text,   quantity integer NOT NULL,   total_cost numeric(15,2) NOT NULL,   tax_included boolean DEFAULT true,   tax_rate numeric(5,2),   cost_without_tax numeric(15,2),   order_date timestamp with time zone NOT NULL,   incoterm text,   lead_time_days integer,   is_active boolean DEFAULT true,   notes text,   created_by uuid NOT NULL,   created_at timestamp with time zone NOT NULL DEFAULT now(),   product_sku text,   product_name text ); 

ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_pkey PRIMARY KEY (id);

ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_product_cost_history_supplier_product ON public.product_cost_history USING btree (supplier_id, product_id);
CREATE INDEX idx_product_cost_history_order_date ON public.product_cost_history USING btree (order_date DESC);
CREATE INDEX idx_product_cost_history_purchase_order ON public.product_cost_history USING btree (purchase_order_id);
CREATE UNIQUE INDEX idx_product_cost_history_sku_active_unique ON public.product_cost_history USING btree (product_sku) WHERE ((is_active = true) AND (product_sku IS NOT NULL));
CREATE INDEX idx_product_cost_history_sku_active ON public.product_cost_history USING btree (product_sku, is_active, order_date DESC) WHERE (is_active = true);
CREATE INDEX idx_product_cost_history_sku ON public.product_cost_history USING btree (product_sku);
CREATE INDEX idx_product_cost_history_supplier_sku ON public.product_cost_history USING btree (supplier_id, product_sku, order_date DESC);

