-- =====================================================
-- Migration: 008
-- Table: incoterm_cost_templates
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE incoterm_cost_templates (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  incoterm_code TEXT NOT NULL,
  cost_items JSONB NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE incoterm_cost_templates ADD CONSTRAINT incoterm_cost_templates_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE incoterm_cost_templates ADD CONSTRAINT incoterm_cost_templates_code_key UNIQUE (incoterm_code);

-- Indexes
CREATE UNIQUE INDEX incoterm_cost_templates_code_key ON public.incoterm_cost_templates USING btree (incoterm_code);
