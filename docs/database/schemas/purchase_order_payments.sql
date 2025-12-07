-- =====================================================
-- Table: purchase_order_payments
-- Generated: 2025-12-07 21:48:59
-- =====================================================

CREATE TABLE purchase_order_payments (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   purchase_order_id text NOT NULL,   payment_type text NOT NULL,   amount numeric(15,2) NOT NULL,   currency text NOT NULL DEFAULT 'CNY'::text,   payment_date date NOT NULL,   payment_method text,   bank_name text,   account_number text,   transaction_reference text,   receipt_file_id text,   receipt_file_path text,   verification_status text NOT NULL DEFAULT 'pending'::text,   verified_by uuid,   verified_at timestamp with time zone,   rejection_reason text,   notes text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   created_by uuid,   updated_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_pkey PRIMARY KEY (id);

ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES users (id);

CREATE INDEX idx_po_payments_po_id ON public.purchase_order_payments USING btree (purchase_order_id);
CREATE INDEX idx_po_payments_payment_date ON public.purchase_order_payments USING btree (payment_date);
CREATE INDEX idx_po_payments_verification_status ON public.purchase_order_payments USING btree (verification_status);
CREATE INDEX idx_po_payments_created_at ON public.purchase_order_payments USING btree (created_at);

