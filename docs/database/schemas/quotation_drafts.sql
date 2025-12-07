-- =====================================================
-- Table: quotation_drafts
-- Generated: 2025-12-07 21:49:00
-- =====================================================

CREATE TABLE quotation_drafts (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   project_id text NOT NULL,   customer_id text NOT NULL,   created_by uuid NOT NULL,   draft_data jsonb NOT NULL DEFAULT '{}'::jsonb,   incoterm text DEFAULT 'FOB'::text,   origin_port text,   destination_port text,   cost_allocation jsonb DEFAULT '{}'::jsonb,   pending_inquiries ARRAY DEFAULT '{}'::text[],   service_costs jsonb DEFAULT '{}'::jsonb,   status text DEFAULT 'editing'::text,   converted_to_quotation_id text,   converted_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   last_accessed_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_pkey PRIMARY KEY (id);

ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_converted_to_quotation_id_fkey FOREIGN KEY (converted_to_quotation_id) REFERENCES quotations (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

CREATE INDEX idx_quotation_drafts_created_by ON public.quotation_drafts USING btree (created_by);
CREATE INDEX idx_quotation_drafts_customer_id ON public.quotation_drafts USING btree (customer_id);
CREATE INDEX idx_quotation_drafts_last_accessed ON public.quotation_drafts USING btree (last_accessed_at DESC);
CREATE INDEX idx_quotation_drafts_project_id ON public.quotation_drafts USING btree (project_id);
CREATE INDEX idx_quotation_drafts_status ON public.quotation_drafts USING btree (status);

