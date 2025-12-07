-- =====================================================
-- Table: projects
-- Generated: 2025-12-07 21:48:58
-- =====================================================

CREATE TABLE projects (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   project_number text NOT NULL,   name text NOT NULL,   customer_id text NOT NULL,   customer_name text NOT NULL,   type text DEFAULT 'Standard'::text,   status text DEFAULT 'Lead'::text,   stage text DEFAULT 'Inquiry'::text,   priority text DEFAULT 'Normal'::text,   incoterm text DEFAULT 'FOB'::text,   port_of_loading text,   port_of_destination text,   currency text DEFAULT 'CNY'::text,   exchange_rate numeric(10,4) DEFAULT 1.0,   estimated_value numeric(15,2) DEFAULT 0,   probability integer DEFAULT 0,   tags ARRAY DEFAULT '{}'::text[],   notes text,   owner_id uuid NOT NULL,   created_by uuid NOT NULL,   expected_close_date timestamp with time zone,   closed_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE projects ADD CONSTRAINT projects_pkey PRIMARY KEY (id);

ALTER TABLE projects ADD CONSTRAINT projects_project_number_key UNIQUE (project_number);

ALTER TABLE projects ADD CONSTRAINT projects_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE projects ADD CONSTRAINT projects_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE projects ADD CONSTRAINT projects_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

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

