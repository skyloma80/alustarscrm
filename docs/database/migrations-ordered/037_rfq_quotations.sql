-- =====================================================
-- Migration: 037
-- Table: rfq_quotations
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE rfq_quotations (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  supplier_id TEXT NOT NULL,
  quotation_number TEXT,
  quoted_by TEXT,
  quoted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  currency TEXT DEFAULT 'CNY'::text,
  incoterm TEXT,
  payment_terms TEXT,
  delivery_terms TEXT,
  lead_time_days INTEGER,
  valid_from DATE DEFAULT CURRENT_DATE,
  valid_until DATE,
  total_amount NUMERIC(15,2),
  status TEXT DEFAULT 'received'::text,
  quality_score NUMERIC(3,2),
  price_score NUMERIC(3,2),
  delivery_score NUMERIC(3,2),
  overall_score NUMERIC(3,2),
  notes TEXT,
  ai_analysis JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  rfq_id TEXT NOT NULL
);

-- Primary Key
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_rfq_new_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_rfq_quotations_quoted_at ON public.rfq_quotations USING btree (quoted_at DESC);
CREATE INDEX idx_rfq_quotations_rfq_id ON public.rfq_quotations USING btree (rfq_id);
CREATE INDEX idx_rfq_quotations_status ON public.rfq_quotations USING btree (status);
CREATE INDEX idx_rfq_quotations_supplier_id ON public.rfq_quotations USING btree (supplier_id);
