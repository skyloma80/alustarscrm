-- =====================================================
-- Migration: 028
-- Table: quotations
-- Dependency Level: 2
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE quotations (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_number TEXT NOT NULL,
  project_id TEXT,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  version INTEGER DEFAULT 1,
  status TEXT DEFAULT 'Draft'::text,
  currency TEXT DEFAULT 'CNY'::text,
  exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  incoterm TEXT DEFAULT 'FOB'::text,
  port_of_loading TEXT,
  port_of_destination TEXT,
  shipping_method TEXT,
  payment_term TEXT DEFAULT 'T/T'::text,
  validity_days INTEGER DEFAULT 30,
  delivery_days INTEGER DEFAULT 30,
  total_amount NUMERIC(15,2) DEFAULT 0,
  discount NUMERIC(15,2) DEFAULT 0,
  final_amount NUMERIC(15,2) DEFAULT 0,
  notes TEXT,
  terms_and_conditions TEXT,
  prepared_by UUID NOT NULL,
  approved_by UUID,
  approved_at TIMESTAMP WITH TIME ZONE,
  sent_at TIMESTAMP WITH TIME ZONE,
  expired_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  cost_breakdown JSONB DEFAULT '{}'::jsonb,
  total_weight NUMERIC(15,3),
  total_volume NUMERIC(15,3),
  pdf_file_path TEXT
);

-- Primary Key
ALTER TABLE quotations ADD CONSTRAINT quotations_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE quotations ADD CONSTRAINT quotations_quotation_number_key UNIQUE (quotation_number);

-- Foreign Keys
ALTER TABLE quotations ADD CONSTRAINT quotations_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES users (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_prepared_by_fkey FOREIGN KEY (prepared_by) REFERENCES users (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

-- Indexes
CREATE UNIQUE INDEX quotations_quotation_number_key ON public.quotations USING btree (quotation_number);
CREATE INDEX idx_quotations_customer_id ON public.quotations USING btree (customer_id);
CREATE INDEX idx_quotations_expired_at ON public.quotations USING btree (expired_at);
CREATE INDEX idx_quotations_prepared_by ON public.quotations USING btree (prepared_by);
CREATE INDEX idx_quotations_project_id ON public.quotations USING btree (project_id);
CREATE INDEX idx_quotations_sent_at ON public.quotations USING btree (sent_at DESC);
CREATE INDEX idx_quotations_status ON public.quotations USING btree (status);
CREATE INDEX idx_quotations_version ON public.quotations USING btree (quotation_number, version);
CREATE INDEX idx_quotations_pdf_file_path ON public.quotations USING btree (pdf_file_path) WHERE (pdf_file_path IS NOT NULL);
