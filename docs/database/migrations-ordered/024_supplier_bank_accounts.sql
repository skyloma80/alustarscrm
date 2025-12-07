-- =====================================================
-- Migration: 024
-- Table: supplier_bank_accounts
-- Dependency Level: 1
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE supplier_bank_accounts (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  supplier_id TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_holder_name TEXT,
  swift_code TEXT,
  iban TEXT,
  currency TEXT DEFAULT 'USD'::text,
  is_primary BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE supplier_bank_accounts ADD CONSTRAINT supplier_bank_accounts_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE supplier_bank_accounts ADD CONSTRAINT supplier_bank_accounts_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_supplier_bank_accounts_is_primary ON public.supplier_bank_accounts USING btree (supplier_id, is_primary) WHERE (is_primary = true);
CREATE INDEX idx_supplier_bank_accounts_supplier_id ON public.supplier_bank_accounts USING btree (supplier_id);
