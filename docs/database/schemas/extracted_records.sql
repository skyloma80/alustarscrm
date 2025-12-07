-- =====================================================
-- Table: extracted_records
-- Generated: 2025-12-07 21:48:49
-- =====================================================

CREATE TABLE extracted_records (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   job_id text NOT NULL,   source_file_id text NOT NULL,   source_location text,   extraction_method text NOT NULL,   record_type text NOT NULL,   raw_data jsonb NOT NULL,   mapped_data jsonb,   confidence_score numeric(5,2) DEFAULT 0,   validation_status text DEFAULT 'pending'::text,   validation_errors ARRAY,   ai_suggestions jsonb,   processing_status text DEFAULT 'pending'::text,   target_table text,   target_record_id text,   user_reviewed boolean DEFAULT false,   user_approved boolean DEFAULT false,   user_feedback text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_pkey PRIMARY KEY (id);

ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_job_id_fkey FOREIGN KEY (job_id) REFERENCES document_processing_jobs (id);
ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_source_file_id_fkey FOREIGN KEY (source_file_id) REFERENCES files (id);

CREATE INDEX idx_extracted_records_job_id ON public.extracted_records USING btree (job_id);
CREATE INDEX idx_extracted_records_mapped_data ON public.extracted_records USING gin (mapped_data);
CREATE INDEX idx_extracted_records_processing_status ON public.extracted_records USING btree (processing_status);
CREATE INDEX idx_extracted_records_raw_data ON public.extracted_records USING gin (raw_data);
CREATE INDEX idx_extracted_records_record_type ON public.extracted_records USING btree (record_type);
CREATE INDEX idx_extracted_records_source_file_id ON public.extracted_records USING btree (source_file_id);
CREATE INDEX idx_extracted_records_user_reviewed ON public.extracted_records USING btree (user_reviewed);
CREATE INDEX idx_extracted_records_validation_status ON public.extracted_records USING btree (validation_status);

