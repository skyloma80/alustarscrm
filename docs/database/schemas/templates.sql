-- =====================================================
-- Table: templates
-- Generated: 2025-12-07 21:49:08
-- =====================================================

CREATE TABLE templates (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   name text NOT NULL,   description text,   category text,   status text DEFAULT 'Active'::text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE templates ADD CONSTRAINT templates_pkey PRIMARY KEY (id);


