-- =====================================================
-- Table: document_processing_jobs
-- Generated: 2025-12-07 21:48:49
-- =====================================================

CREATE TABLE document_processing_jobs (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   job_number text NOT NULL,   project_id text,   file_ids ARRAY NOT NULL,   agent_name text NOT NULL,   agent_version text DEFAULT '1.0.0'::text,   processing_config jsonb DEFAULT '{}'::jsonb,   status text DEFAULT 'pending'::text,   progress integer DEFAULT 0,   total_files_processed integer DEFAULT 0,   successful_extractions integer DEFAULT 0,   failed_extractions integer DEFAULT 0,   total_records_created integer DEFAULT 0,   total_records_updated integer DEFAULT 0,   processing_summary jsonb DEFAULT '{}'::jsonb,   error_details jsonb DEFAULT '{}'::jsonb,   execution_logs ARRAY,   started_by uuid NOT NULL,   started_at timestamp with time zone DEFAULT now(),   completed_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_pkey PRIMARY KEY (id);

ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_job_number_key UNIQUE (job_number);

ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_started_by_fkey FOREIGN KEY (started_by) REFERENCES users (id);

CREATE UNIQUE INDEX document_processing_jobs_job_number_key ON public.document_processing_jobs USING btree (job_number);
CREATE INDEX idx_document_processing_jobs_agent_name ON public.document_processing_jobs USING btree (agent_name);
CREATE INDEX idx_document_processing_jobs_config ON public.document_processing_jobs USING gin (processing_config);
CREATE INDEX idx_document_processing_jobs_project_id ON public.document_processing_jobs USING btree (project_id);
CREATE INDEX idx_document_processing_jobs_started_at ON public.document_processing_jobs USING btree (started_at DESC);
CREATE INDEX idx_document_processing_jobs_started_by ON public.document_processing_jobs USING btree (started_by);
CREATE INDEX idx_document_processing_jobs_status ON public.document_processing_jobs USING btree (status);

