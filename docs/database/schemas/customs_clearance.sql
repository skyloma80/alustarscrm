-- =====================================================
-- Table: customs_clearance
-- Generated: 2025-12-07 21:48:49
-- =====================================================

CREATE TABLE customs_clearance (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   shipment_id text NOT NULL,   customs_declaration_number text,   customs_date date,   customs_office text,   customs_broker text,   commercial_invoice_number text,   status text NOT NULL DEFAULT 'preparing'::text,   submitted_at timestamp with time zone,   cleared_at timestamp with time zone,   documents jsonb,   notes text,   created_by text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   updated_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_pkey PRIMARY KEY (id);

ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_shipment_id_fkey FOREIGN KEY (shipment_id) REFERENCES shipments (id);

CREATE INDEX idx_customs_clearance_shipment_id ON public.customs_clearance USING btree (shipment_id);
CREATE INDEX idx_customs_clearance_status ON public.customs_clearance USING btree (status);
CREATE INDEX idx_customs_clearance_customs_date ON public.customs_clearance USING btree (customs_date);
CREATE UNIQUE INDEX idx_customs_clearance_shipment ON public.customs_clearance USING btree (shipment_id);

