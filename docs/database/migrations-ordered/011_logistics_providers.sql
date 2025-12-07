-- =====================================================
-- Migration: 011
-- Table: logistics_providers
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE logistics_providers (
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
  service_types TEXT[] DEFAULT '{}'::text[],
  service_areas TEXT[] DEFAULT '{}'::text[],
  transport_modes TEXT[] DEFAULT '{}'::text[],
  has_own_fleet BOOLEAN DEFAULT false,
  vehicle_types TEXT[] DEFAULT '{}'::text[],
  special_vehicles TEXT[] DEFAULT '{}'::text[],
  has_warehouse BOOLEAN DEFAULT false,
  warehouse_area NUMERIC(10,2),
  warehouse_locations TEXT[] DEFAULT '{}'::text[],
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  on_time_rate NUMERIC(5,2),
  payment_terms TEXT,
  credit_limit NUMERIC(15,2),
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
ALTER TABLE logistics_providers ADD CONSTRAINT logistics_providers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE logistics_providers ADD CONSTRAINT logistics_providers_company_code_key UNIQUE (company_code);

-- Indexes
CREATE UNIQUE INDEX logistics_providers_company_code_key ON public.logistics_providers USING btree (company_code);
CREATE INDEX idx_logistics_providers_preferred ON public.logistics_providers USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_logistics_providers_rating ON public.logistics_providers USING btree (rating DESC);
CREATE INDEX idx_logistics_providers_service_types ON public.logistics_providers USING gin (service_types);
CREATE INDEX idx_logistics_providers_status ON public.logistics_providers USING btree (status);
