-- =====================================================
-- Migration: 013
-- Table: payment_terms
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE payment_terms (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT NOT NULL,
  type TEXT NOT NULL,
  days INTEGER,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE payment_terms ADD CONSTRAINT payment_terms_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE payment_terms ADD CONSTRAINT payment_terms_code_key UNIQUE (code);

-- Indexes
CREATE UNIQUE INDEX payment_terms_code_key ON public.payment_terms USING btree (code);
