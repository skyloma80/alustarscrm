-- =====================================================
-- Table: rfq_quotation_items
-- Generated: 2025-12-07 21:49:04
-- =====================================================

CREATE TABLE rfq_quotation_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_id text NOT NULL,   product_id text,   product_name text NOT NULL,   product_description text,   specifications text,   quantity integer NOT NULL,   unit text DEFAULT 'pcs'::text,   unit_price numeric(15,2) NOT NULL,   total_price numeric(15,2) NOT NULL,   moq integer,   lead_time_days integer,   origin_country text,   is_selected boolean DEFAULT false,   selection_reason text,   notes text,   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_pkey PRIMARY KEY (id);

ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_rfq_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES rfq_quotations (id);

CREATE INDEX idx_rfq_quotation_items_product_id ON public.rfq_quotation_items USING btree (product_id);
CREATE INDEX idx_rfq_quotation_items_quotation_id ON public.rfq_quotation_items USING btree (quotation_id);
CREATE INDEX idx_rfq_quotation_items_selected ON public.rfq_quotation_items USING btree (is_selected) WHERE (is_selected = true);

