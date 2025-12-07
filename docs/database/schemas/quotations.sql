-- =====================================================
-- Table: quotations
-- Generated: 2025-12-07 21:49:02
-- =====================================================

CREATE TABLE quotations (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_number text NOT NULL,   project_id text,   customer_id text NOT NULL,   customer_name text NOT NULL,   version integer DEFAULT 1,   status text DEFAULT 'Draft'::text,   currency text DEFAULT 'CNY'::text,   exchange_rate numeric(10,4) DEFAULT 1.0,   incoterm text DEFAULT 'FOB'::text,   port_of_loading text,   port_of_destination text,   shipping_method text,   payment_term text DEFAULT 'T/T'::text,   validity_days integer DEFAULT 30,   delivery_days integer DEFAULT 30,   total_amount numeric(15,2) DEFAULT 0,   discount numeric(15,2) DEFAULT 0,   final_amount numeric(15,2) DEFAULT 0,   notes text,   terms_and_conditions text,   prepared_by uuid NOT NULL,   approved_by uuid,   approved_at timestamp with time zone,   sent_at timestamp with time zone,   expired_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   cost_breakdown jsonb DEFAULT '{}'::jsonb,   total_weight numeric(15,3),   total_volume numeric(15,3),   pdf_file_path text ); 

ALTER TABLE quotations ADD CONSTRAINT quotations_pkey PRIMARY KEY (id);

ALTER TABLE quotations ADD CONSTRAINT quotations_quotation_number_key UNIQUE (quotation_number);

ALTER TABLE quotations ADD CONSTRAINT quotations_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES users (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_prepared_by_fkey FOREIGN KEY (prepared_by) REFERENCES users (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

CREATE UNIQUE INDEX quotations_quotation_number_key ON public.quotations USING btree (quotation_number);
CREATE INDEX idx_quotations_customer_id ON public.quotations USING btree (customer_id);
CREATE INDEX idx_quotations_expired_at ON public.quotations USING btree (expired_at);
CREATE INDEX idx_quotations_prepared_by ON public.quotations USING btree (prepared_by);
CREATE INDEX idx_quotations_project_id ON public.quotations USING btree (project_id);
CREATE INDEX idx_quotations_sent_at ON public.quotations USING btree (sent_at DESC);
CREATE INDEX idx_quotations_status ON public.quotations USING btree (status);
CREATE INDEX idx_quotations_version ON public.quotations USING btree (quotation_number, version);
CREATE INDEX idx_quotations_pdf_file_path ON public.quotations USING btree (pdf_file_path) WHERE (pdf_file_path IS NOT NULL);

