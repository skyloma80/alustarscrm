-- =====================================================
-- Migration: 007
-- Table: freight_forwarders
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE freight_forwarders (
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
  nvocc_license VARCHAR(100),
  iata_code VARCHAR(50),
  fmc_license VARCHAR(100),
  transport_modes TEXT[] DEFAULT '{}'::text[],
  shipping_lines TEXT[] DEFAULT '{}'::text[],
  airlines TEXT[] DEFAULT '{}'::text[],
  service_routes TEXT[] DEFAULT '{}'::text[],
  main_ports TEXT[] DEFAULT '{}'::text[],
  has_port_agent BOOLEAN DEFAULT false,
  has_customs_clearance BOOLEAN DEFAULT false,
  has_warehouse BOOLEAN DEFAULT false,
  warehouse_locations TEXT[] DEFAULT '{}'::text[],
  has_trucking BOOLEAN DEFAULT false,
  has_insurance BOOLEAN DEFAULT false,
  has_consolidation BOOLEAN DEFAULT false,
  tracking_system_url VARCHAR(200),
  has_api BOOLEAN DEFAULT false,
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_shipments INTEGER DEFAULT 0,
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
ALTER TABLE freight_forwarders ADD CONSTRAINT freight_forwarders_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE freight_forwarders ADD CONSTRAINT freight_forwarders_company_code_key UNIQUE (company_code);

-- Indexes
CREATE UNIQUE INDEX freight_forwarders_company_code_key ON public.freight_forwarders USING btree (company_code);
CREATE INDEX idx_freight_forwarders_modes ON public.freight_forwarders USING gin (transport_modes);
CREATE INDEX idx_freight_forwarders_preferred ON public.freight_forwarders USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_freight_forwarders_rating ON public.freight_forwarders USING btree (rating DESC);
CREATE INDEX idx_freight_forwarders_routes ON public.freight_forwarders USING gin (service_routes);
CREATE INDEX idx_freight_forwarders_status ON public.freight_forwarders USING btree (status);
