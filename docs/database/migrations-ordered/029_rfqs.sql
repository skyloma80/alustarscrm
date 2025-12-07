-- =====================================================
-- Migration: 029
-- Table: rfqs
-- Dependency Level: 2
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE rfqs (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  rfq_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  project_id TEXT,
  customer_id TEXT,
  currency TEXT DEFAULT 'CNY'::text,
  incoterm TEXT,
  payment_terms TEXT,
  expected_delivery_date DATE,
  status TEXT DEFAULT 'draft'::text,
  ai_analysis JSONB,
  ai_analyzed_at TIMESTAMP WITH TIME ZONE,
  agent_config JSONB,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  attachments TEXT[] DEFAULT '{}'::text[],
  issue_date DATE,
  response_deadline DATE,
  required_by_date DATE,
  special_instructions TEXT,
  port_of_loading TEXT,
  port_of_destination TEXT,
  sent_at TIMESTAMP WITH TIME ZONE
);

-- Primary Key
ALTER TABLE rfqs ADD CONSTRAINT rfqs_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE rfqs ADD CONSTRAINT rfqs_rfq_number_key UNIQUE (rfq_number);

-- Foreign Keys
ALTER TABLE rfqs ADD CONSTRAINT rfqs_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE rfqs ADD CONSTRAINT rfqs_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE rfqs ADD CONSTRAINT rfqs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

-- Indexes
CREATE UNIQUE INDEX rfqs_rfq_number_key ON public.rfqs USING btree (rfq_number);
CREATE INDEX idx_rfqs_created_at ON public.rfqs USING btree (created_at DESC);
CREATE INDEX idx_rfqs_customer_id ON public.rfqs USING btree (customer_id);
CREATE INDEX idx_rfqs_project_id ON public.rfqs USING btree (project_id);
CREATE INDEX idx_rfqs_rfq_number ON public.rfqs USING btree (rfq_number);
CREATE INDEX idx_rfqs_status ON public.rfqs USING btree (status);
