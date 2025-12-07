-- =====================================================
-- Migration: 005
-- Table: customs_brokers
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE customs_brokers (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  broker_name VARCHAR(200) NOT NULL,
  broker_code VARCHAR(50),
  short_name VARCHAR(100),
  contact_person VARCHAR(100),
  contact_title VARCHAR(50),
  email VARCHAR(200),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  wechat_id VARCHAR(100),
  address TEXT,
  website VARCHAR(200),
  customs_code VARCHAR(100),
  license_number VARCHAR(100),
  license_expire_date DATE,
  aeo_certification VARCHAR(50),
  service_ports TEXT[] DEFAULT '{}'::text[],
  service_types TEXT[] DEFAULT '{}'::text[],
  licensed_products TEXT[] DEFAULT '{}'::text[],
  special_capabilities TEXT[] DEFAULT '{}'::text[],
  has_inspection_service BOOLEAN DEFAULT false,
  has_fumigation_service BOOLEAN DEFAULT false,
  has_eport BOOLEAN DEFAULT false,
  has_customs_system BOOLEAN DEFAULT false,
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_declarations INTEGER DEFAULT 0,
  clearance_time_avg INTEGER,
  typical_fee_range VARCHAR(100),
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
ALTER TABLE customs_brokers ADD CONSTRAINT customs_brokers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE customs_brokers ADD CONSTRAINT customs_brokers_broker_code_key UNIQUE (broker_code);

-- Indexes
CREATE UNIQUE INDEX customs_brokers_broker_code_key ON public.customs_brokers USING btree (broker_code);
CREATE INDEX idx_customs_brokers_ports ON public.customs_brokers USING gin (service_ports);
CREATE INDEX idx_customs_brokers_preferred ON public.customs_brokers USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_customs_brokers_rating ON public.customs_brokers USING btree (rating DESC);
CREATE INDEX idx_customs_brokers_status ON public.customs_brokers USING btree (status);
