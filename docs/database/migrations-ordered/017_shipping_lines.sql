-- =====================================================
-- Migration: 017
-- Table: shipping_lines
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE shipping_lines (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT NOT NULL,
  type TEXT NOT NULL,
  website TEXT,
  contact TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE shipping_lines ADD CONSTRAINT shipping_lines_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE shipping_lines ADD CONSTRAINT shipping_lines_code_key UNIQUE (code);

-- Indexes
CREATE UNIQUE INDEX shipping_lines_code_key ON public.shipping_lines USING btree (code);
