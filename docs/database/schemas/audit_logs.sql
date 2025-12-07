-- =====================================================
-- Table: audit_logs
-- Generated: 2025-12-07 21:48:46
-- =====================================================

CREATE TABLE audit_logs (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   table_name text NOT NULL,   record_id text NOT NULL,   action text NOT NULL,   old_data jsonb,   new_data jsonb,   changed_fields ARRAY,   user_id uuid,   user_email text,   ip_address text,   user_agent text,   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);

ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id);

CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at DESC);
CREATE INDEX idx_audit_logs_record_id ON public.audit_logs USING btree (record_id);
CREATE INDEX idx_audit_logs_table_name ON public.audit_logs USING btree (table_name);
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);

