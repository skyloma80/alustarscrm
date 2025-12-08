-- =====================================================
-- Migration: 048
-- Table: invoices
-- Dependency Level: 5
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE invoices (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  invoice_type TEXT NOT NULL,
  invoice_number TEXT NOT NULL,
  order_id TEXT NOT NULL,
  shipment_id TEXT,
  invoice_date DATE NOT NULL,
  due_date DATE,
  customer_info JSONB NOT NULL,
  items JSONB NOT NULL,
  subtotal NUMERIC(15,2) NOT NULL,
  tax_amount NUMERIC(15,2) DEFAULT 0,
  total_amount NUMERIC(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD'::text,
  payment_terms TEXT,
  incoterm TEXT,
  delivery_terms TEXT,
  status TEXT NOT NULL DEFAULT 'draft'::text,
  file_path TEXT,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  additional_charges JSONB,
  additional_amount NUMERIC(15,2) DEFAULT 0,
  document_path TEXT,
  document_url TEXT
);

-- Primary Key
ALTER TABLE invoices ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE invoices ADD CONSTRAINT invoices_invoice_number_key UNIQUE (invoice_number);

-- Foreign Keys
ALTER TABLE invoices ADD CONSTRAINT invoices_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE invoices ADD CONSTRAINT invoices_shipment_id_fkey FOREIGN KEY (shipment_id) REFERENCES shipments (id);
ALTER TABLE invoices ADD CONSTRAINT invoices_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users (id);

-- Indexes
CREATE UNIQUE INDEX invoices_invoice_number_key ON public.invoices USING btree (invoice_number);
CREATE INDEX idx_invoices_order_id ON public.invoices USING btree (order_id);
CREATE INDEX idx_invoices_shipment_id ON public.invoices USING btree (shipment_id);
CREATE INDEX idx_invoices_invoice_type ON public.invoices USING btree (invoice_type);
CREATE INDEX idx_invoices_invoice_number ON public.invoices USING btree (invoice_number);
CREATE INDEX idx_invoices_invoice_date ON public.invoices USING btree (invoice_date);
CREATE INDEX idx_invoices_created_by ON public.invoices USING btree (created_by);
