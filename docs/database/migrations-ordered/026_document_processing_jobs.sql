-- =====================================================
-- Migration: 026
-- Table: document_processing_jobs
-- Dependency Level: 2
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE document_processing_jobs (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  job_number TEXT NOT NULL,
  project_id TEXT,
  file_ids TEXT[] NOT NULL,
  agent_name TEXT NOT NULL,
  agent_version TEXT DEFAULT '1.0.0'::text,
  processing_config JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'pending'::text,
  progress INTEGER DEFAULT 0,
  total_files_processed INTEGER DEFAULT 0,
  successful_extractions INTEGER DEFAULT 0,
  failed_extractions INTEGER DEFAULT 0,
  total_records_created INTEGER DEFAULT 0,
  total_records_updated INTEGER DEFAULT 0,
  processing_summary JSONB DEFAULT '{}'::jsonb,
  error_details JSONB DEFAULT '{}'::jsonb,
  execution_logs TEXT[],
  started_by UUID NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_job_number_key UNIQUE (job_number);

-- Foreign Keys
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_started_by_fkey FOREIGN KEY (started_by) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX document_processing_jobs_job_number_key ON public.document_processing_jobs USING btree (job_number);
CREATE INDEX idx_document_processing_jobs_agent_name ON public.document_processing_jobs USING btree (agent_name);
CREATE INDEX idx_document_processing_jobs_config ON public.document_processing_jobs USING gin (processing_config);
CREATE INDEX idx_document_processing_jobs_project_id ON public.document_processing_jobs USING btree (project_id);
CREATE INDEX idx_document_processing_jobs_started_at ON public.document_processing_jobs USING btree (started_at DESC);
CREATE INDEX idx_document_processing_jobs_started_by ON public.document_processing_jobs USING btree (started_by);
CREATE INDEX idx_document_processing_jobs_status ON public.document_processing_jobs USING btree (status);
