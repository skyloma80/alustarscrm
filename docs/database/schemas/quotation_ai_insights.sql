-- =====================================================
-- Table: quotation_ai_insights
-- Generated: 2025-12-07 21:49:00
-- =====================================================

CREATE TABLE quotation_ai_insights (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_id text NOT NULL,   recommended_products jsonb DEFAULT '[]'::jsonb,   pricing_suggestions jsonb DEFAULT '[]'::jsonb,   profit_analysis jsonb DEFAULT '{}'::jsonb,   competitive_analysis jsonb DEFAULT '{}'::jsonb,   generated_content jsonb DEFAULT '{}'::jsonb,   scenarios jsonb DEFAULT '[]'::jsonb,   ai_model_used text,   confidence_score numeric(5,2),   analysis_version text DEFAULT '1.0'::text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_ai_insights ADD CONSTRAINT quotation_ai_insights_pkey PRIMARY KEY (id);

ALTER TABLE quotation_ai_insights ADD CONSTRAINT quotation_ai_insights_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

CREATE INDEX idx_quotation_ai_insights_quotation_id ON public.quotation_ai_insights USING btree (quotation_id);

