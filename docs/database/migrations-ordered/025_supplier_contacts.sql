-- =====================================================
-- Migration: 025
-- Table: supplier_contacts
-- Dependency Level: 1
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE supplier_contacts (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  supplier_id TEXT NOT NULL,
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
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE supplier_contacts ADD CONSTRAINT supplier_contacts_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE supplier_contacts ADD CONSTRAINT supplier_contacts_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_supplier_contacts_email ON public.supplier_contacts USING btree (email);
CREATE INDEX idx_supplier_contacts_is_primary ON public.supplier_contacts USING btree (supplier_id, is_primary);
CREATE INDEX idx_supplier_contacts_supplier_id ON public.supplier_contacts USING btree (supplier_id);
