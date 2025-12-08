-- =====================================================
-- Migration: 022
-- Table: leads
-- Dependency Level: 1
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE leads (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  lead_number TEXT NOT NULL,
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  country TEXT NOT NULL,
  industry TEXT,
  source TEXT DEFAULT 'Other'::text,
  status TEXT DEFAULT 'New'::text,
  score INTEGER DEFAULT 0,
  notes TEXT,
  created_by UUID NOT NULL,
  converted BOOLEAN DEFAULT false,
  converted_to_customer_id TEXT,
  converted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE leads ADD CONSTRAINT leads_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE leads ADD CONSTRAINT leads_lead_number_key UNIQUE (lead_number);

-- Foreign Keys
ALTER TABLE leads ADD CONSTRAINT leads_converted_to_customer_id_fkey FOREIGN KEY (converted_to_customer_id) REFERENCES customers (id);
ALTER TABLE leads ADD CONSTRAINT leads_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX leads_lead_number_key ON public.leads USING btree (lead_number);
CREATE INDEX idx_leads_converted ON public.leads USING btree (converted);
CREATE INDEX idx_leads_country ON public.leads USING btree (country);
CREATE INDEX idx_leads_created_at ON public.leads USING btree (created_at DESC);
CREATE INDEX idx_leads_industry ON public.leads USING btree (industry);
CREATE INDEX idx_leads_created_by ON public.leads USING btree (created_by);
CREATE INDEX idx_leads_status ON public.leads USING btree (status);
