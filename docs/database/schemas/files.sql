-- =====================================================
-- Table: files
-- Generated: 2025-12-07 21:48:50
-- =====================================================

CREATE TABLE files (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   name text NOT NULL,   path text NOT NULL,   size integer NOT NULL,   type text NOT NULL,   tags ARRAY DEFAULT '{}'::text[],   scope text NOT NULL,   ref_id text,   uploaded_by uuid NOT NULL,   document_type text DEFAULT 'general'::text,   analysis_metadata jsonb DEFAULT '{}'::jsonb,   created_at timestamp with time zone DEFAULT now(),   created_by uuid,   category text ); 

ALTER TABLE files ADD CONSTRAINT files_pkey PRIMARY KEY (id);

ALTER TABLE files ADD CONSTRAINT files_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE files ADD CONSTRAINT files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES users (id);

CREATE INDEX idx_files_analysis_metadata ON public.files USING gin (analysis_metadata);
CREATE INDEX idx_files_created_at ON public.files USING btree (created_at DESC);
CREATE INDEX idx_files_document_type ON public.files USING btree (document_type);
CREATE INDEX idx_files_scope_ref_id ON public.files USING btree (scope, ref_id);
CREATE INDEX idx_files_uploaded_by ON public.files USING btree (uploaded_by);
CREATE INDEX idx_files_created_by ON public.files USING btree (created_by);
CREATE INDEX idx_files_category ON public.files USING btree (category);
CREATE INDEX idx_files_scope_category ON public.files USING btree (scope, category);

