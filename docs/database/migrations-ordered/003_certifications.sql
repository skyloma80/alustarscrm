-- =====================================================
-- Migration: 003
-- Table: certifications
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE certifications (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT NOT NULL,
  issuer TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE certifications ADD CONSTRAINT certifications_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE certifications ADD CONSTRAINT certifications_code_key UNIQUE (code);

-- Indexes
CREATE UNIQUE INDEX certifications_code_key ON public.certifications USING btree (code);
