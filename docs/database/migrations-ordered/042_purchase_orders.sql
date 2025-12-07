-- =====================================================
-- Migration: 042
-- Table: purchase_orders
-- Dependency Level: 4
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE purchase_orders (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  po_number TEXT NOT NULL,
  rfq_id TEXT,
  project_id TEXT,
  supplier_id TEXT NOT NULL,
  order_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expected_delivery_date TIMESTAMP WITH TIME ZONE,
  buyer_details JSONB,
  supplier_name TEXT NOT NULL,
  supplier_address JSONB,
  supplier_contact TEXT,
  subtotal NUMERIC(15,2) DEFAULT 0,
  tax_rate NUMERIC(5,2) DEFAULT 0,
  tax_amount NUMERIC(15,2) DEFAULT 0,
  grand_total NUMERIC(15,2) DEFAULT 0,
  status TEXT DEFAULT 'Draft'::text,
  notes TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  purpose TEXT DEFAULT 'finished_goods'::text,
  currency TEXT DEFAULT 'CNY'::text,
  paid_amount NUMERIC(15,2) DEFAULT 0,
  payment_terms TEXT,
  payment_due_date DATE,
  sales_order_id TEXT
);

-- Primary Key
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_po_number_key UNIQUE (po_number);

-- Foreign Keys
ALTER TABLE purchase_orders ADD CONSTRAINT fk_purchase_orders_sales_order FOREIGN KEY (sales_order_id) REFERENCES orders (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE UNIQUE INDEX purchase_orders_po_number_key ON public.purchase_orders USING btree (po_number);
CREATE INDEX idx_purchase_orders_created_by ON public.purchase_orders USING btree (created_by);
CREATE INDEX idx_purchase_orders_expected_delivery_date ON public.purchase_orders USING btree (expected_delivery_date);
CREATE INDEX idx_purchase_orders_order_date ON public.purchase_orders USING btree (order_date DESC);
CREATE INDEX idx_purchase_orders_po_number ON public.purchase_orders USING btree (po_number);
CREATE INDEX idx_purchase_orders_project_id ON public.purchase_orders USING btree (project_id);
CREATE INDEX idx_purchase_orders_status ON public.purchase_orders USING btree (status);
CREATE INDEX idx_purchase_orders_supplier_id ON public.purchase_orders USING btree (supplier_id);
CREATE INDEX idx_purchase_orders_rfq_id ON public.purchase_orders USING btree (rfq_id);
CREATE INDEX idx_purchase_orders_currency ON public.purchase_orders USING btree (currency);
CREATE INDEX idx_purchase_orders_sales_order_id ON public.purchase_orders USING btree (sales_order_id);
