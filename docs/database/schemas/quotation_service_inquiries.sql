-- =====================================================
-- Table: quotation_service_inquiries
-- Generated: 2025-12-07 21:49:02
-- =====================================================

CREATE TABLE quotation_service_inquiries (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_draft_id text NOT NULL,   service_type text NOT NULL,   provider_id text,   provider_name text,   provider_contact text,   inquiry_details jsonb NOT NULL,   status text DEFAULT 'pending'::text,   quoted_amount numeric(15,2),   quoted_currency text DEFAULT 'USD'::text,   quote_details jsonb,   quote_valid_until timestamp with time zone,   quote_received_at timestamp with time zone,   notes text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_service_inquiries ADD CONSTRAINT quotation_service_inquiries_pkey PRIMARY KEY (id);

ALTER TABLE quotation_service_inquiries ADD CONSTRAINT quotation_service_inquiries_quotation_draft_id_fkey FOREIGN KEY (quotation_draft_id) REFERENCES quotation_drafts (id);

CREATE INDEX idx_quotation_service_inquiries_draft_id ON public.quotation_service_inquiries USING btree (quotation_draft_id);
CREATE INDEX idx_quotation_service_inquiries_provider ON public.quotation_service_inquiries USING btree (provider_id);
CREATE INDEX idx_quotation_service_inquiries_status ON public.quotation_service_inquiries USING btree (status);
CREATE INDEX idx_quotation_service_inquiries_type ON public.quotation_service_inquiries USING btree (service_type);

