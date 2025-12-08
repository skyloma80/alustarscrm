-- =====================================================
-- Migration: 047
-- Table: customs_clearance
-- Dependency Level: 5
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE customs_clearance (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  shipment_id TEXT NOT NULL,
  customs_declaration_number TEXT,
  customs_date DATE,
  customs_office TEXT,
  customs_broker TEXT,
  commercial_invoice_number TEXT,
  status TEXT NOT NULL DEFAULT 'preparing'::text,
  submitted_at TIMESTAMP WITH TIME ZONE,
  cleared_at TIMESTAMP WITH TIME ZONE,
  documents JSONB,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_shipment_id_fkey FOREIGN KEY (shipment_id) REFERENCES shipments (id);
ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users (id);

-- Indexes
CREATE INDEX idx_customs_clearance_shipment_id ON public.customs_clearance USING btree (shipment_id);
CREATE INDEX idx_customs_clearance_status ON public.customs_clearance USING btree (status);
CREATE INDEX idx_customs_clearance_customs_date ON public.customs_clearance USING btree (customs_date);
CREATE INDEX idx_customs_clearance_created_by ON public.customs_clearance USING btree (created_by);
CREATE UNIQUE INDEX idx_customs_clearance_shipment ON public.customs_clearance USING btree (shipment_id);
