-- =====================================================
-- Table: rfq_quotations
-- Generated: 2025-12-07 21:49:04
-- =====================================================

CREATE TABLE rfq_quotations (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   supplier_id text NOT NULL,   quotation_number text,   quoted_by text,   quoted_at timestamp with time zone DEFAULT now(),   currency text DEFAULT 'CNY'::text,   incoterm text,   payment_terms text,   delivery_terms text,   lead_time_days integer,   valid_from date DEFAULT CURRENT_DATE,   valid_until date,   total_amount numeric(15,2),   status text DEFAULT 'received'::text,   quality_score numeric(3,2),   price_score numeric(3,2),   delivery_score numeric(3,2),   overall_score numeric(3,2),   notes text,   ai_analysis jsonb,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   rfq_id text NOT NULL ); 

ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_pkey PRIMARY KEY (id);

ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_rfq_new_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_rfq_quotations_quoted_at ON public.rfq_quotations USING btree (quoted_at DESC);
CREATE INDEX idx_rfq_quotations_rfq_id ON public.rfq_quotations USING btree (rfq_id);
CREATE INDEX idx_rfq_quotations_status ON public.rfq_quotations USING btree (status);
CREATE INDEX idx_rfq_quotations_supplier_id ON public.rfq_quotations USING btree (supplier_id);

