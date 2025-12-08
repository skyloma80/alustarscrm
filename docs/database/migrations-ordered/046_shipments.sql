-- =====================================================
-- Migration: 046
-- Table: shipments
-- Dependency Level: 4
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE shipments (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_id TEXT NOT NULL,
  shipment_number TEXT NOT NULL,
  batch_number INTEGER NOT NULL,
  items JSONB NOT NULL,
  shipment_date DATE,
  estimated_delivery_date DATE,
  actual_delivery_date DATE,
  transport_mode TEXT,
  carrier TEXT,
  vessel_name TEXT,
  voyage_number TEXT,
  container_number TEXT,
  container_type TEXT,
  seal_number TEXT,
  flight_number TEXT,
  awb_number TEXT,
  port_of_loading TEXT,
  port_of_discharge TEXT,
  bl_number TEXT,
  bl_type TEXT,
  bl_date DATE,
  freight_forwarder TEXT,
  booking_number TEXT,
  etd DATE,
  atd DATE,
  eta DATE,
  ata DATE,
  status TEXT NOT NULL DEFAULT 'preparing'::text,
  tracking_url TEXT,
  loading_photos JSONB,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE shipments ADD CONSTRAINT shipments_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE shipments ADD CONSTRAINT shipments_shipment_number_key UNIQUE (shipment_number);

-- Foreign Keys
ALTER TABLE shipments ADD CONSTRAINT shipments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE shipments ADD CONSTRAINT shipments_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users (id);

-- Indexes
CREATE UNIQUE INDEX shipments_shipment_number_key ON public.shipments USING btree (shipment_number);
CREATE INDEX idx_shipments_order_id ON public.shipments USING btree (order_id);
CREATE INDEX idx_shipments_shipment_number ON public.shipments USING btree (shipment_number);
CREATE INDEX idx_shipments_status ON public.shipments USING btree (status);
CREATE INDEX idx_shipments_shipment_date ON public.shipments USING btree (shipment_date);
CREATE INDEX idx_shipments_created_by ON public.shipments USING btree (created_by);
CREATE UNIQUE INDEX idx_shipments_order_batch ON public.shipments USING btree (order_id, batch_number);
