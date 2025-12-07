-- =====================================================
-- Migration: 053
-- Table: rfq_product_selections
-- Dependency Level: 5
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE rfq_product_selections (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  rfq_id TEXT NOT NULL,
  product_id TEXT,
  selected_quotation_id TEXT NOT NULL,
  selected_quotation_item_id TEXT NOT NULL,
  selected_supplier_id TEXT NOT NULL,
  unit_price NUMERIC(15,2) NOT NULL,
  currency TEXT DEFAULT 'USD'::text,
  selection_reason TEXT,
  selection_notes TEXT,
  selected_by UUID NOT NULL,
  selected_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  rfq_item_id TEXT
);

-- Primary Key
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_rfq_item_id_fkey FOREIGN KEY (rfq_item_id) REFERENCES rfq_items (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_by_fkey FOREIGN KEY (selected_by) REFERENCES users (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_quotation_id_fkey FOREIGN KEY (selected_quotation_id) REFERENCES rfq_quotations (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_quotation_item_id_fkey FOREIGN KEY (selected_quotation_item_id) REFERENCES rfq_quotation_items (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_supplier_id_fkey FOREIGN KEY (selected_supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_rfq_product_selections_product ON public.rfq_product_selections USING btree (product_id);
CREATE INDEX idx_rfq_product_selections_rfq ON public.rfq_product_selections USING btree (rfq_id);
CREATE INDEX idx_rfq_product_selections_rfq_item ON public.rfq_product_selections USING btree (rfq_item_id);
CREATE INDEX idx_rfq_product_selections_supplier ON public.rfq_product_selections USING btree (selected_supplier_id);
CREATE UNIQUE INDEX idx_rfq_selections_unique ON public.rfq_product_selections USING btree (rfq_id, COALESCE(rfq_item_id, product_id));
