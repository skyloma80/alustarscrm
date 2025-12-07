-- =====================================================
-- Table: incoterm_cost_templates
-- Generated: 2025-12-07 21:48:51
-- =====================================================

CREATE TABLE incoterm_cost_templates (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   incoterm_code text NOT NULL,   cost_items jsonb NOT NULL,   display_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE incoterm_cost_templates ADD CONSTRAINT incoterm_cost_templates_pkey PRIMARY KEY (id);

ALTER TABLE incoterm_cost_templates ADD CONSTRAINT incoterm_cost_templates_code_key UNIQUE (incoterm_code);

CREATE UNIQUE INDEX incoterm_cost_templates_code_key ON public.incoterm_cost_templates USING btree (incoterm_code);

