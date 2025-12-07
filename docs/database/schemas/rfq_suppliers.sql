-- =====================================================
-- Table: rfq_suppliers
-- Generated: 2025-12-07 21:49:05
-- =====================================================

CREATE TABLE rfq_suppliers (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   rfq_id text NOT NULL,   supplier_id text NOT NULL,   sent_at timestamp with time zone,   sent_to_email text,   send_status text DEFAULT 'pending'::text,   replied_at timestamp with time zone,   reply_status text DEFAULT 'pending'::text,   notes text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_pkey PRIMARY KEY (id);

ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_rfq_id_supplier_id_key UNIQUE (rfq_id, supplier_id);

ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE UNIQUE INDEX rfq_suppliers_rfq_id_supplier_id_key ON public.rfq_suppliers USING btree (rfq_id, supplier_id);
CREATE INDEX idx_rfq_suppliers_reply_status ON public.rfq_suppliers USING btree (reply_status);
CREATE INDEX idx_rfq_suppliers_rfq_id ON public.rfq_suppliers USING btree (rfq_id);
CREATE INDEX idx_rfq_suppliers_send_status ON public.rfq_suppliers USING btree (send_status);
CREATE INDEX idx_rfq_suppliers_sent_at ON public.rfq_suppliers USING btree (sent_at DESC);
CREATE INDEX idx_rfq_suppliers_supplier_id ON public.rfq_suppliers USING btree (supplier_id);

