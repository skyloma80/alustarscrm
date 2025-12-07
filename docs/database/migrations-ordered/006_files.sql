-- =====================================================
-- Migration: 006
-- Table: files
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE files (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  size INTEGER NOT NULL,
  type TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}'::text[],
  scope TEXT NOT NULL,
  ref_id TEXT,
  uploaded_by UUID NOT NULL,
  document_type TEXT DEFAULT 'general'::text,
  analysis_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID,
  category TEXT
);

-- Primary Key
ALTER TABLE files ADD CONSTRAINT files_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE files ADD CONSTRAINT files_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE files ADD CONSTRAINT files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES users (id);

-- Indexes
CREATE INDEX idx_files_analysis_metadata ON public.files USING gin (analysis_metadata);
CREATE INDEX idx_files_created_at ON public.files USING btree (created_at DESC);
CREATE INDEX idx_files_document_type ON public.files USING btree (document_type);
CREATE INDEX idx_files_scope_ref_id ON public.files USING btree (scope, ref_id);
CREATE INDEX idx_files_uploaded_by ON public.files USING btree (uploaded_by);
CREATE INDEX idx_files_created_by ON public.files USING btree (created_by);
CREATE INDEX idx_files_category ON public.files USING btree (category);
CREATE INDEX idx_files_scope_category ON public.files USING btree (scope, category);
