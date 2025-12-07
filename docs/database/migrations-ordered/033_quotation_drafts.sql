-- =====================================================
-- Migration: 033
-- Table: quotation_drafts
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE quotation_drafts (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  project_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  created_by UUID NOT NULL,
  draft_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  incoterm TEXT DEFAULT 'FOB'::text,
  origin_port TEXT,
  destination_port TEXT,
  cost_allocation JSONB DEFAULT '{}'::jsonb,
  pending_inquiries TEXT[] DEFAULT '{}'::text[],
  service_costs JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'editing'::text,
  converted_to_quotation_id TEXT,
  converted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_converted_to_quotation_id_fkey FOREIGN KEY (converted_to_quotation_id) REFERENCES quotations (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

-- Indexes
CREATE INDEX idx_quotation_drafts_created_by ON public.quotation_drafts USING btree (created_by);
CREATE INDEX idx_quotation_drafts_customer_id ON public.quotation_drafts USING btree (customer_id);
CREATE INDEX idx_quotation_drafts_last_accessed ON public.quotation_drafts USING btree (last_accessed_at DESC);
CREATE INDEX idx_quotation_drafts_project_id ON public.quotation_drafts USING btree (project_id);
CREATE INDEX idx_quotation_drafts_status ON public.quotation_drafts USING btree (status);
