-- =====================================================
-- Migration: 016
-- Table: service_inquiry_records
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE service_inquiry_records (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  inquiry_number VARCHAR(50) NOT NULL,
  project_id UUID,
  cost_budget_id UUID,
  cost_item_id UUID,
  service_category VARCHAR(50) NOT NULL,
  provider_type VARCHAR(50) NOT NULL,
  provider_id UUID NOT NULL,
  provider_name VARCHAR(200),
  contact_person VARCHAR(100),
  inquiry_type VARCHAR(100) NOT NULL,
  inquiry_details JSONB NOT NULL,
  contact_method VARCHAR(50),
  recipient_email VARCHAR(200),
  recipient_phone VARCHAR(50),
  recipient_wechat VARCHAR(100),
  email_subject VARCHAR(500),
  email_body TEXT,
  status VARCHAR(50) DEFAULT 'DRAFT'::character varying,
  sent_at TIMESTAMP WITH TIME ZONE,
  response_at TIMESTAMP WITH TIME ZONE,
  follow_up_at TIMESTAMP WITH TIME ZONE,
  quoted_amount NUMERIC(15,2),
  quoted_currency VARCHAR(10) DEFAULT 'CNY'::character varying,
  quoted_amount_cny NUMERIC(15,2),
  exchange_rate NUMERIC(10,4),
  validity_period INTEGER,
  payment_terms TEXT,
  lead_time INTEGER,
  special_terms TEXT,
  is_best_offer BOOLEAN DEFAULT false,
  comparison_notes TEXT,
  notes TEXT,
  attachments TEXT[] DEFAULT '{}'::text[],
  internal_notes TEXT,
  metadata JSONB,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE service_inquiry_records ADD CONSTRAINT service_inquiry_records_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE service_inquiry_records ADD CONSTRAINT service_inquiry_records_inquiry_number_key UNIQUE (inquiry_number);

-- Indexes
CREATE UNIQUE INDEX service_inquiry_records_inquiry_number_key ON public.service_inquiry_records USING btree (inquiry_number);
CREATE INDEX idx_service_inquiry_category ON public.service_inquiry_records USING btree (service_category);
CREATE INDEX idx_service_inquiry_cost_budget ON public.service_inquiry_records USING btree (cost_budget_id);
CREATE INDEX idx_service_inquiry_cost_item ON public.service_inquiry_records USING btree (cost_item_id);
CREATE INDEX idx_service_inquiry_number ON public.service_inquiry_records USING btree (inquiry_number);
CREATE INDEX idx_service_inquiry_project ON public.service_inquiry_records USING btree (project_id);
CREATE INDEX idx_service_inquiry_provider ON public.service_inquiry_records USING btree (provider_type, provider_id);
CREATE INDEX idx_service_inquiry_sent_at ON public.service_inquiry_records USING btree (sent_at DESC);
CREATE INDEX idx_service_inquiry_status ON public.service_inquiry_records USING btree (status);
