-- =====================================================
-- Migration: 004
-- Table: customers
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE customers (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  customer_number TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT,
  type TEXT DEFAULT 'Prospect'::text,
  industry TEXT,
  country TEXT NOT NULL,
  city TEXT,
  address TEXT,
  website TEXT,
  tax_id TEXT,
  rating INTEGER DEFAULT 0,
  credit_limit NUMERIC(15,2) DEFAULT 0,
  payment_term TEXT DEFAULT 'T/T'::text,
  currency TEXT DEFAULT 'CNY'::text,
  email TEXT,
  phone TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  source TEXT DEFAULT 'Other'::text,
  notes TEXT,
  owner_id UUID,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  short_name TEXT
);

-- Primary Key
ALTER TABLE customers ADD CONSTRAINT customers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE customers ADD CONSTRAINT customers_customer_number_key UNIQUE (customer_number);

-- Foreign Keys
ALTER TABLE customers ADD CONSTRAINT customers_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE customers ADD CONSTRAINT customers_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX customers_customer_number_key ON public.customers USING btree (customer_number);
CREATE INDEX idx_customers_country ON public.customers USING btree (country);
CREATE INDEX idx_customers_created_at ON public.customers USING btree (created_at DESC);
CREATE INDEX idx_customers_industry ON public.customers USING btree (industry);
CREATE INDEX idx_customers_owner_id ON public.customers USING btree (owner_id);
CREATE INDEX idx_customers_rating ON public.customers USING btree (rating);
CREATE INDEX idx_customers_type ON public.customers USING btree (type);
CREATE INDEX idx_customers_short_name ON public.customers USING btree (short_name);
