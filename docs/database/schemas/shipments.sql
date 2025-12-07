-- =====================================================
-- Table: shipments
-- Generated: 2025-12-07 21:49:06
-- =====================================================

CREATE TABLE shipments (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_id text NOT NULL,   shipment_number text NOT NULL,   batch_number integer NOT NULL,   items jsonb NOT NULL,   shipment_date date,   estimated_delivery_date date,   actual_delivery_date date,   transport_mode text,   carrier text,   vessel_name text,   voyage_number text,   container_number text,   container_type text,   seal_number text,   flight_number text,   awb_number text,   port_of_loading text,   port_of_discharge text,   bl_number text,   bl_type text,   bl_date date,   freight_forwarder text,   booking_number text,   etd date,   atd date,   eta date,   ata date,   status text NOT NULL DEFAULT 'preparing'::text,   tracking_url text,   loading_photos jsonb,   notes text,   created_by text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   updated_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE shipments ADD CONSTRAINT shipments_pkey PRIMARY KEY (id);

ALTER TABLE shipments ADD CONSTRAINT shipments_shipment_number_key UNIQUE (shipment_number);

ALTER TABLE shipments ADD CONSTRAINT shipments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

CREATE UNIQUE INDEX shipments_shipment_number_key ON public.shipments USING btree (shipment_number);
CREATE INDEX idx_shipments_order_id ON public.shipments USING btree (order_id);
CREATE INDEX idx_shipments_shipment_number ON public.shipments USING btree (shipment_number);
CREATE INDEX idx_shipments_status ON public.shipments USING btree (status);
CREATE INDEX idx_shipments_shipment_date ON public.shipments USING btree (shipment_date);
CREATE UNIQUE INDEX idx_shipments_order_batch ON public.shipments USING btree (order_id, batch_number);

