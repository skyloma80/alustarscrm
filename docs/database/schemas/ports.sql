-- =====================================================
-- Table: ports
-- Generated: 2025-12-07 21:48:56
-- =====================================================

CREATE TABLE ports (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   code text NOT NULL,   name text NOT NULL,   name_cn text NOT NULL,   country text NOT NULL,   country_cn text NOT NULL,   city text,   type text NOT NULL,   is_active boolean DEFAULT true,   sort_order integer DEFAULT 0,   description text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE ports ADD CONSTRAINT ports_pkey PRIMARY KEY (id);

ALTER TABLE ports ADD CONSTRAINT ports_code_key UNIQUE (code);

CREATE UNIQUE INDEX ports_code_key ON public.ports USING btree (code);

