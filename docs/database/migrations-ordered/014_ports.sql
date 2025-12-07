-- =====================================================
-- Migration: 014
-- Table: ports
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE ports (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT NOT NULL,
  country TEXT NOT NULL,
  country_cn TEXT NOT NULL,
  city TEXT,
  type TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE ports ADD CONSTRAINT ports_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE ports ADD CONSTRAINT ports_code_key UNIQUE (code);

-- Indexes
CREATE UNIQUE INDEX ports_code_key ON public.ports USING btree (code);
