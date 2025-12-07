-- =====================================================
-- Migration: 030
-- Table: extracted_records
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE extracted_records (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  job_id TEXT NOT NULL,
  source_file_id TEXT NOT NULL,
  source_location TEXT,
  extraction_method TEXT NOT NULL,
  record_type TEXT NOT NULL,
  raw_data JSONB NOT NULL,
  mapped_data JSONB,
  confidence_score NUMERIC(5,2) DEFAULT 0,
  validation_status TEXT DEFAULT 'pending'::text,
  validation_errors TEXT[],
  ai_suggestions JSONB,
  processing_status TEXT DEFAULT 'pending'::text,
  target_table TEXT,
  target_record_id TEXT,
  user_reviewed BOOLEAN DEFAULT false,
  user_approved BOOLEAN DEFAULT false,
  user_feedback TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_job_id_fkey FOREIGN KEY (job_id) REFERENCES document_processing_jobs (id);
ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_source_file_id_fkey FOREIGN KEY (source_file_id) REFERENCES files (id);

-- Indexes
CREATE INDEX idx_extracted_records_job_id ON public.extracted_records USING btree (job_id);
CREATE INDEX idx_extracted_records_mapped_data ON public.extracted_records USING gin (mapped_data);
CREATE INDEX idx_extracted_records_processing_status ON public.extracted_records USING btree (processing_status);
CREATE INDEX idx_extracted_records_raw_data ON public.extracted_records USING gin (raw_data);
CREATE INDEX idx_extracted_records_record_type ON public.extracted_records USING btree (record_type);
CREATE INDEX idx_extracted_records_source_file_id ON public.extracted_records USING btree (source_file_id);
CREATE INDEX idx_extracted_records_user_reviewed ON public.extracted_records USING btree (user_reviewed);
CREATE INDEX idx_extracted_records_validation_status ON public.extracted_records USING btree (validation_status);
