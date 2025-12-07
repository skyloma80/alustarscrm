-- =====================================================
-- Migration: 009
-- Table: inspection_agencies
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE inspection_agencies (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  agency_name VARCHAR(200) NOT NULL,
  agency_code VARCHAR(50),
  short_name VARCHAR(100),
  contact_person VARCHAR(100),
  contact_title VARCHAR(50),
  email VARCHAR(200),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  wechat_id VARCHAR(100),
  address TEXT,
  website VARCHAR(200),
  certifications TEXT[] DEFAULT '{}'::text[],
  license_number VARCHAR(100),
  license_expire_date DATE,
  inspection_types TEXT[] DEFAULT '{}'::text[],
  industry_focus TEXT[] DEFAULT '{}'::text[],
  test_capabilities TEXT[] DEFAULT '{}'::text[],
  service_countries TEXT[] DEFAULT '{}'::text[],
  service_cities TEXT[] DEFAULT '{}'::text[],
  has_lab BOOLEAN DEFAULT false,
  lab_locations TEXT[] DEFAULT '{}'::text[],
  lab_certifications TEXT[] DEFAULT '{}'::text[],
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_inspections INTEGER DEFAULT 0,
  pass_rate NUMERIC(5,2),
  typical_cost_range VARCHAR(100),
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
ALTER TABLE inspection_agencies ADD CONSTRAINT inspection_agencies_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE inspection_agencies ADD CONSTRAINT inspection_agencies_agency_code_key UNIQUE (agency_code);

-- Indexes
CREATE UNIQUE INDEX inspection_agencies_agency_code_key ON public.inspection_agencies USING btree (agency_code);
CREATE INDEX idx_inspection_agencies_industry ON public.inspection_agencies USING gin (industry_focus);
CREATE INDEX idx_inspection_agencies_preferred ON public.inspection_agencies USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_inspection_agencies_rating ON public.inspection_agencies USING btree (rating DESC);
CREATE INDEX idx_inspection_agencies_status ON public.inspection_agencies USING btree (status);
CREATE INDEX idx_inspection_agencies_types ON public.inspection_agencies USING gin (inspection_types);
