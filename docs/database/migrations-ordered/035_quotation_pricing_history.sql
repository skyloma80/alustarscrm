-- =====================================================
-- Migration: 035
-- Table: quotation_pricing_history
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE quotation_pricing_history (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_sku TEXT,
  customer_id TEXT,
  customer_name TEXT NOT NULL,
  quotation_id TEXT,
  unit_price NUMERIC(15,2) NOT NULL,
  quantity INTEGER,
  currency TEXT DEFAULT 'USD'::text,
  cost_at_time NUMERIC(15,2),
  effective_cost NUMERIC(15,2),
  profit_margin NUMERIC(5,2),
  quotation_status TEXT,
  was_accepted BOOLEAN DEFAULT false,
  negotiated_price NUMERIC(15,2),
  final_order_value NUMERIC(15,2),
  quoted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  decision_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

-- Indexes
CREATE INDEX idx_quotation_pricing_history_customer_id ON public.quotation_pricing_history USING btree (customer_id);
CREATE INDEX idx_quotation_pricing_history_product_id ON public.quotation_pricing_history USING btree (product_id);
CREATE INDEX idx_quotation_pricing_history_quotation_id ON public.quotation_pricing_history USING btree (quotation_id);
CREATE INDEX idx_quotation_pricing_history_quoted_at ON public.quotation_pricing_history USING btree (quoted_at DESC);
CREATE INDEX idx_quotation_pricing_history_was_accepted ON public.quotation_pricing_history USING btree (was_accepted);
