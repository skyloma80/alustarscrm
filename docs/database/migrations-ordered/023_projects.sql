-- =====================================================
-- Migration: 023
-- Table: projects
-- Dependency Level: 1
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE projects (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  project_number TEXT NOT NULL,
  name TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  type TEXT DEFAULT 'Standard'::text,
  status TEXT DEFAULT 'Lead'::text,
  stage TEXT DEFAULT 'Inquiry'::text,
  priority TEXT DEFAULT 'Normal'::text,
  incoterm TEXT DEFAULT 'FOB'::text,
  port_of_loading TEXT,
  port_of_destination TEXT,
  currency TEXT DEFAULT 'CNY'::text,
  exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  estimated_value NUMERIC(15,2) DEFAULT 0,
  probability INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}'::text[],
  notes TEXT,
  owner_id UUID NOT NULL,
  created_by UUID NOT NULL,
  expected_close_date TIMESTAMP WITH TIME ZONE,
  closed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE projects ADD CONSTRAINT projects_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE projects ADD CONSTRAINT projects_project_number_key UNIQUE (project_number);

-- Foreign Keys
ALTER TABLE projects ADD CONSTRAINT projects_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE projects ADD CONSTRAINT projects_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE projects ADD CONSTRAINT projects_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX projects_project_number_key ON public.projects USING btree (project_number);
CREATE INDEX idx_projects_created_at ON public.projects USING btree (created_at DESC);
CREATE INDEX idx_projects_created_by ON public.projects USING btree (created_by);
CREATE INDEX idx_projects_customer_id ON public.projects USING btree (customer_id);
CREATE INDEX idx_projects_estimated_value ON public.projects USING btree (estimated_value DESC);
CREATE INDEX idx_projects_expected_close_date ON public.projects USING btree (expected_close_date);
CREATE INDEX idx_projects_owner_id ON public.projects USING btree (owner_id);
CREATE INDEX idx_projects_priority ON public.projects USING btree (priority);
CREATE INDEX idx_projects_probability ON public.projects USING btree (probability DESC);
CREATE INDEX idx_projects_stage ON public.projects USING btree (stage);
CREATE INDEX idx_projects_status ON public.projects USING btree (status);
CREATE INDEX idx_projects_type ON public.projects USING btree (type);
CREATE INDEX idx_projects_name_trgm ON public.projects USING gin (name gin_trgm_ops);
CREATE INDEX idx_projects_customer_name_trgm ON public.projects USING gin (customer_name gin_trgm_ops);
CREATE INDEX idx_projects_project_number_trgm ON public.projects USING gin (project_number gin_trgm_ops);
CREATE INDEX idx_projects_status_created_at ON public.projects USING btree (status, created_at DESC);
CREATE INDEX idx_projects_stage_created_at ON public.projects USING btree (stage, created_at DESC);
