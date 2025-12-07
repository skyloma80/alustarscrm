-- =====================================================
-- Migration: 044
-- Table: quotation_service_inquiries
-- Dependency Level: 4
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE quotation_service_inquiries (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_draft_id TEXT NOT NULL,
  service_type TEXT NOT NULL,
  provider_id TEXT,
  provider_name TEXT,
  provider_contact TEXT,
  inquiry_details JSONB NOT NULL,
  status TEXT DEFAULT 'pending'::text,
  quoted_amount NUMERIC(15,2),
  quoted_currency TEXT DEFAULT 'USD'::text,
  quote_details JSONB,
  quote_valid_until TIMESTAMP WITH TIME ZONE,
  quote_received_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_service_inquiries ADD CONSTRAINT quotation_service_inquiries_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_service_inquiries ADD CONSTRAINT quotation_service_inquiries_quotation_draft_id_fkey FOREIGN KEY (quotation_draft_id) REFERENCES quotation_drafts (id);

-- Indexes
CREATE INDEX idx_quotation_service_inquiries_draft_id ON public.quotation_service_inquiries USING btree (quotation_draft_id);
CREATE INDEX idx_quotation_service_inquiries_provider ON public.quotation_service_inquiries USING btree (provider_id);
CREATE INDEX idx_quotation_service_inquiries_status ON public.quotation_service_inquiries USING btree (status);
CREATE INDEX idx_quotation_service_inquiries_type ON public.quotation_service_inquiries USING btree (service_type);
