-- =====================================================
-- Migration: 018
-- Table: suppliers
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE suppliers (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  supplier_number TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT,
  type TEXT DEFAULT 'Manufacturer'::text,
  country TEXT NOT NULL,
  city TEXT,
  address TEXT,
  website TEXT,
  tax_id TEXT,
  rating INTEGER DEFAULT 0,
  payment_term TEXT DEFAULT 'T/T'::text,
  currency TEXT DEFAULT 'CNY'::text,
  email TEXT,
  phone TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  business_registration_no TEXT,
  industry TEXT,
  review_count INTEGER DEFAULT 0,
  billing_address JSONB,
  shipping_address JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  short_name TEXT,
  created_by UUID
);

-- Primary Key
ALTER TABLE suppliers ADD CONSTRAINT suppliers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE suppliers ADD CONSTRAINT suppliers_supplier_number_key UNIQUE (supplier_number);

-- Foreign Keys
ALTER TABLE suppliers ADD CONSTRAINT suppliers_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX suppliers_supplier_number_key ON public.suppliers USING btree (supplier_number);
CREATE INDEX idx_suppliers_country ON public.suppliers USING btree (country);
CREATE INDEX idx_suppliers_created_at ON public.suppliers USING btree (created_at DESC);
CREATE INDEX idx_suppliers_industry ON public.suppliers USING btree (industry);
CREATE INDEX idx_suppliers_is_active ON public.suppliers USING btree (is_active);
CREATE INDEX idx_suppliers_rating ON public.suppliers USING btree (rating);
CREATE INDEX idx_suppliers_type ON public.suppliers USING btree (type);
CREATE INDEX idx_suppliers_short_name ON public.suppliers USING btree (short_name);
CREATE INDEX idx_suppliers_created_by ON public.suppliers USING btree (created_by);
