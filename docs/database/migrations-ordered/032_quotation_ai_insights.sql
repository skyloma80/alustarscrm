-- =====================================================
-- Migration: 032
-- Table: quotation_ai_insights
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE quotation_ai_insights (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_id TEXT NOT NULL,
  recommended_products JSONB DEFAULT '[]'::jsonb,
  pricing_suggestions JSONB DEFAULT '[]'::jsonb,
  profit_analysis JSONB DEFAULT '{}'::jsonb,
  competitive_analysis JSONB DEFAULT '{}'::jsonb,
  generated_content JSONB DEFAULT '{}'::jsonb,
  scenarios JSONB DEFAULT '[]'::jsonb,
  ai_model_used TEXT,
  confidence_score NUMERIC(5,2),
  analysis_version TEXT DEFAULT '1.0'::text,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_ai_insights ADD CONSTRAINT quotation_ai_insights_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_ai_insights ADD CONSTRAINT quotation_ai_insights_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

-- Indexes
CREATE INDEX idx_quotation_ai_insights_quotation_id ON public.quotation_ai_insights USING btree (quotation_id);
