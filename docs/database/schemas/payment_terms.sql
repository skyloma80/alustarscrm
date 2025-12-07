-- =====================================================
-- Table: payment_terms
-- Generated: 2025-12-07 21:48:56
-- =====================================================

CREATE TABLE payment_terms (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   code text NOT NULL,   name text NOT NULL,   name_cn text NOT NULL,   type text NOT NULL,   days integer,   description text,   is_active boolean DEFAULT true,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE payment_terms ADD CONSTRAINT payment_terms_pkey PRIMARY KEY (id);

ALTER TABLE payment_terms ADD CONSTRAINT payment_terms_code_key UNIQUE (code);

CREATE UNIQUE INDEX payment_terms_code_key ON public.payment_terms USING btree (code);

