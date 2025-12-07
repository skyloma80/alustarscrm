-- =====================================================
-- Migration: 038
-- Table: rfq_suppliers
-- Dependency Level: 3
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE rfq_suppliers (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  rfq_id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE,
  sent_to_email TEXT,
  send_status TEXT DEFAULT 'pending'::text,
  replied_at TIMESTAMP WITH TIME ZONE,
  reply_status TEXT DEFAULT 'pending'::text,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_rfq_id_supplier_id_key UNIQUE (rfq_id, supplier_id);

-- Foreign Keys
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE UNIQUE INDEX rfq_suppliers_rfq_id_supplier_id_key ON public.rfq_suppliers USING btree (rfq_id, supplier_id);
CREATE INDEX idx_rfq_suppliers_reply_status ON public.rfq_suppliers USING btree (reply_status);
CREATE INDEX idx_rfq_suppliers_rfq_id ON public.rfq_suppliers USING btree (rfq_id);
CREATE INDEX idx_rfq_suppliers_send_status ON public.rfq_suppliers USING btree (send_status);
CREATE INDEX idx_rfq_suppliers_sent_at ON public.rfq_suppliers USING btree (sent_at DESC);
CREATE INDEX idx_rfq_suppliers_supplier_id ON public.rfq_suppliers USING btree (supplier_id);
