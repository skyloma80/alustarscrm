-- =====================================================
-- Table: certifications
-- Generated: 2025-12-07 21:48:47
-- =====================================================

CREATE TABLE certifications (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   code text NOT NULL,   name text NOT NULL,   name_cn text NOT NULL,   issuer text,   description text,   is_active boolean DEFAULT true,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE certifications ADD CONSTRAINT certifications_pkey PRIMARY KEY (id);

ALTER TABLE certifications ADD CONSTRAINT certifications_code_key UNIQUE (code);

CREATE UNIQUE INDEX certifications_code_key ON public.certifications USING btree (code);

