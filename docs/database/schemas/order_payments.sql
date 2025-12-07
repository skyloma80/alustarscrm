-- =====================================================
-- Table: order_payments
-- Generated: 2025-12-07 21:48:55
-- =====================================================

CREATE TABLE order_payments (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_id text NOT NULL,   payment_type text NOT NULL,   amount numeric(15,2) NOT NULL,   currency text NOT NULL DEFAULT 'USD'::text,   payment_date date NOT NULL,   payment_method text,   bank_reference text,   receiving_bank text,   receipt_files jsonb,   verification_status text NOT NULL DEFAULT 'pending'::text,   verified_by text,   verified_at timestamp with time zone,   notes text,   created_by text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   updated_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE order_payments ADD CONSTRAINT order_payments_pkey PRIMARY KEY (id);

ALTER TABLE order_payments ADD CONSTRAINT order_payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

CREATE INDEX idx_order_payments_order_id ON public.order_payments USING btree (order_id);
CREATE INDEX idx_order_payments_payment_date ON public.order_payments USING btree (payment_date);
CREATE INDEX idx_order_payments_verification_status ON public.order_payments USING btree (verification_status);

