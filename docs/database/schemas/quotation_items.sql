-- =====================================================
-- Table: quotation_items
-- Generated: 2025-12-07 21:49:01
-- =====================================================

CREATE TABLE quotation_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_id text NOT NULL,   product_id text,   product_name text NOT NULL,   product_name_cn text,   description text,   specs jsonb,   quantity integer NOT NULL,   unit text DEFAULT 'pcs'::text,   unit_price numeric(15,2) NOT NULL,   total_price numeric(15,2) NOT NULL,   notes text,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   ai_recommended boolean DEFAULT false,   ai_confidence numeric(5,2),   ai_reasoning text,   cost_info jsonb DEFAULT '{}'::jsonb,   profit_margin numeric(5,2),   price_strategy text,   sku text,   part_number text ); 

ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_pkey PRIMARY KEY (id);

ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

CREATE INDEX idx_quotation_items_ai_recommended ON public.quotation_items USING btree (ai_recommended) WHERE (ai_recommended = true);
CREATE INDEX idx_quotation_items_price_strategy ON public.quotation_items USING btree (price_strategy);
CREATE INDEX idx_quotation_items_product_id ON public.quotation_items USING btree (product_id);
CREATE INDEX idx_quotation_items_quotation_id ON public.quotation_items USING btree (quotation_id);
CREATE INDEX idx_quotation_items_sort_order ON public.quotation_items USING btree (quotation_id, sort_order);
CREATE INDEX idx_quotation_items_sku ON public.quotation_items USING btree (sku);
CREATE INDEX idx_quotation_items_part_number ON public.quotation_items USING btree (part_number);

