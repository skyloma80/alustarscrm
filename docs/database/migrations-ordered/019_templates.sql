-- =====================================================
-- Migration: 019
-- Table: templates
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE templates (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  status TEXT DEFAULT 'Active'::text,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE templates ADD CONSTRAINT templates_pkey PRIMARY KEY (id);
