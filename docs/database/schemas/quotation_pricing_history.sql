-- =====================================================
-- Table: quotation_pricing_history
-- Generated: 2025-12-07 21:49:01
-- =====================================================

CREATE TABLE quotation_pricing_history (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   product_id text,   product_name text NOT NULL,   product_sku text,   customer_id text,   customer_name text NOT NULL,   quotation_id text,   unit_price numeric(15,2) NOT NULL,   quantity integer,   currency text DEFAULT 'USD'::text,   cost_at_time numeric(15,2),   effective_cost numeric(15,2),   profit_margin numeric(5,2),   quotation_status text,   was_accepted boolean DEFAULT false,   negotiated_price numeric(15,2),   final_order_value numeric(15,2),   quoted_at timestamp with time zone DEFAULT now(),   decision_date timestamp with time zone,   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_pkey PRIMARY KEY (id);

ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

CREATE INDEX idx_quotation_pricing_history_customer_id ON public.quotation_pricing_history USING btree (customer_id);
CREATE INDEX idx_quotation_pricing_history_product_id ON public.quotation_pricing_history USING btree (product_id);
CREATE INDEX idx_quotation_pricing_history_quotation_id ON public.quotation_pricing_history USING btree (quotation_id);
CREATE INDEX idx_quotation_pricing_history_quoted_at ON public.quotation_pricing_history USING btree (quoted_at DESC);
CREATE INDEX idx_quotation_pricing_history_was_accepted ON public.quotation_pricing_history USING btree (was_accepted);

