-- =====================================================
-- Table: invoices
-- Generated: 2025-12-07 21:48:52
-- =====================================================

CREATE TABLE invoices (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   invoice_type text NOT NULL,   invoice_number text NOT NULL,   order_id text NOT NULL,   shipment_id text,   invoice_date date NOT NULL,   due_date date,   customer_info jsonb NOT NULL,   items jsonb NOT NULL,   subtotal numeric(15,2) NOT NULL,   tax_amount numeric(15,2) DEFAULT 0,   total_amount numeric(15,2) NOT NULL,   currency text NOT NULL DEFAULT 'USD'::text,   payment_terms text,   incoterm text,   delivery_terms text,   status text NOT NULL DEFAULT 'draft'::text,   file_path text,   notes text,   created_by text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   updated_at timestamp with time zone NOT NULL DEFAULT now(),   additional_charges jsonb,   additional_amount numeric(15,2) DEFAULT 0,   document_path text,   document_url text ); 

ALTER TABLE invoices ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);

ALTER TABLE invoices ADD CONSTRAINT invoices_invoice_number_key UNIQUE (invoice_number);

ALTER TABLE invoices ADD CONSTRAINT invoices_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE invoices ADD CONSTRAINT invoices_shipment_id_fkey FOREIGN KEY (shipment_id) REFERENCES shipments (id);

CREATE UNIQUE INDEX invoices_invoice_number_key ON public.invoices USING btree (invoice_number);
CREATE INDEX idx_invoices_order_id ON public.invoices USING btree (order_id);
CREATE INDEX idx_invoices_shipment_id ON public.invoices USING btree (shipment_id);
CREATE INDEX idx_invoices_invoice_type ON public.invoices USING btree (invoice_type);
CREATE INDEX idx_invoices_invoice_number ON public.invoices USING btree (invoice_number);
CREATE INDEX idx_invoices_invoice_date ON public.invoices USING btree (invoice_date);

