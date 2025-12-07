-- =====================================================
-- Table: rfqs
-- Generated: 2025-12-07 21:49:05
-- =====================================================

CREATE TABLE rfqs (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   rfq_number text NOT NULL,   title text NOT NULL,   description text,   project_id text,   customer_id text,   currency text DEFAULT 'CNY'::text,   incoterm text,   payment_terms text,   expected_delivery_date date,   status text DEFAULT 'draft'::text,   ai_analysis jsonb,   ai_analyzed_at timestamp with time zone,   agent_config jsonb,   created_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   attachments ARRAY DEFAULT '{}'::text[],   issue_date date,   response_deadline date,   required_by_date date,   special_instructions text,   port_of_loading text,   port_of_destination text,   sent_at timestamp with time zone ); 

ALTER TABLE rfqs ADD CONSTRAINT rfqs_pkey PRIMARY KEY (id);

ALTER TABLE rfqs ADD CONSTRAINT rfqs_rfq_number_key UNIQUE (rfq_number);

ALTER TABLE rfqs ADD CONSTRAINT rfqs_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE rfqs ADD CONSTRAINT rfqs_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE rfqs ADD CONSTRAINT rfqs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

CREATE UNIQUE INDEX rfqs_rfq_number_key ON public.rfqs USING btree (rfq_number);
CREATE INDEX idx_rfqs_created_at ON public.rfqs USING btree (created_at DESC);
CREATE INDEX idx_rfqs_customer_id ON public.rfqs USING btree (customer_id);
CREATE INDEX idx_rfqs_project_id ON public.rfqs USING btree (project_id);
CREATE INDEX idx_rfqs_rfq_number ON public.rfqs USING btree (rfq_number);
CREATE INDEX idx_rfqs_status ON public.rfqs USING btree (status);

