-- =====================================================
-- Table: shipping_lines
-- Generated: 2025-12-07 21:49:06
-- =====================================================

CREATE TABLE shipping_lines (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   code text NOT NULL,   name text NOT NULL,   name_cn text NOT NULL,   type text NOT NULL,   website text,   contact text,   description text,   is_active boolean DEFAULT true,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE shipping_lines ADD CONSTRAINT shipping_lines_pkey PRIMARY KEY (id);

ALTER TABLE shipping_lines ADD CONSTRAINT shipping_lines_code_key UNIQUE (code);

CREATE UNIQUE INDEX shipping_lines_code_key ON public.shipping_lines USING btree (code);

