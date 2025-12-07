-- =====================================================
-- Migration: 010
-- Table: insurance_companies
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE insurance_companies (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  company_name VARCHAR(200) NOT NULL,
  company_code VARCHAR(50),
  short_name VARCHAR(100),
  contact_person VARCHAR(100),
  contact_title VARCHAR(50),
  email VARCHAR(200),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  wechat_id VARCHAR(100),
  address TEXT,
  website VARCHAR(200),
  license_number VARCHAR(100),
  registration_capital NUMERIC(15,2),
  solvency_ratio NUMERIC(5,2),
  insurance_types TEXT[] DEFAULT '{}'::text[],
  coverage_types TEXT[] DEFAULT '{}'::text[],
  coverage_areas TEXT[] DEFAULT '{}'::text[],
  max_coverage_amount NUMERIC(15,2),
  min_premium NUMERIC(10,2),
  typical_premium_rate VARCHAR(50),
  claim_settlement_period INTEGER,
  claim_settlement_rate NUMERIC(5,2),
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_policies INTEGER DEFAULT 0,
  payment_terms TEXT,
  status VARCHAR(50) DEFAULT 'ACTIVE'::character varying,
  is_preferred BOOLEAN DEFAULT false,
  notes TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  metadata JSONB,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE insurance_companies ADD CONSTRAINT insurance_companies_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE insurance_companies ADD CONSTRAINT insurance_companies_company_code_key UNIQUE (company_code);

-- Indexes
CREATE UNIQUE INDEX insurance_companies_company_code_key ON public.insurance_companies USING btree (company_code);
CREATE INDEX idx_insurance_companies_preferred ON public.insurance_companies USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_insurance_companies_rating ON public.insurance_companies USING btree (rating DESC);
CREATE INDEX idx_insurance_companies_status ON public.insurance_companies USING btree (status);
CREATE INDEX idx_insurance_companies_types ON public.insurance_companies USING gin (insurance_types);
