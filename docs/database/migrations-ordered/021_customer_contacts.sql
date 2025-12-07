-- =====================================================
-- Migration: 021
-- Table: customer_contacts
-- Dependency Level: 1
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE customer_contacts (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  customer_id TEXT NOT NULL,
  name TEXT NOT NULL,
  position TEXT,
  department TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  mobile TEXT,
  wechat TEXT,
  whatsapp TEXT,
  is_primary BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE customer_contacts ADD CONSTRAINT customer_contacts_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE customer_contacts ADD CONSTRAINT customer_contacts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);

-- Indexes
CREATE INDEX idx_customer_contacts_customer_id ON public.customer_contacts USING btree (customer_id);
CREATE INDEX idx_customer_contacts_email ON public.customer_contacts USING btree (email);
CREATE INDEX idx_customer_contacts_is_primary ON public.customer_contacts USING btree (customer_id, is_primary);
