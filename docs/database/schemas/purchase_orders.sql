-- =====================================================
-- Table: purchase_orders
-- Generated: 2025-12-07 21:48:59
-- =====================================================

CREATE TABLE purchase_orders (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   po_number text NOT NULL,   rfq_id text,   project_id text,   supplier_id text NOT NULL,   order_date timestamp with time zone DEFAULT now(),   expected_delivery_date timestamp with time zone,   buyer_details jsonb,   supplier_name text NOT NULL,   supplier_address jsonb,   supplier_contact text,   subtotal numeric(15,2) DEFAULT 0,   tax_rate numeric(5,2) DEFAULT 0,   tax_amount numeric(15,2) DEFAULT 0,   grand_total numeric(15,2) DEFAULT 0,   status text DEFAULT 'Draft'::text,   notes text,   created_by uuid NOT NULL,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   purpose text DEFAULT 'finished_goods'::text,   currency text DEFAULT 'CNY'::text,   paid_amount numeric(15,2) DEFAULT 0,   payment_terms text,   payment_due_date date,   sales_order_id text ); 

ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_pkey PRIMARY KEY (id);

ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_po_number_key UNIQUE (po_number);

ALTER TABLE purchase_orders ADD CONSTRAINT fk_purchase_orders_sales_order FOREIGN KEY (sales_order_id) REFERENCES orders (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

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

