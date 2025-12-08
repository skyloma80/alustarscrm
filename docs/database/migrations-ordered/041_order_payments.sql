-- =====================================================
-- Migration: 041
-- Table: order_payments
-- Dependency Level: 4
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE order_payments (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_id TEXT NOT NULL,
  payment_type TEXT NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD'::text,
  payment_date DATE NOT NULL,
  payment_method TEXT,
  bank_reference TEXT,
  receiving_bank TEXT,
  receipt_files JSONB,
  verification_status TEXT NOT NULL DEFAULT 'pending'::text,
  verified_by TEXT,
  verified_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE order_payments ADD CONSTRAINT order_payments_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE order_payments ADD CONSTRAINT order_payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE order_payments ADD CONSTRAINT order_payments_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users (id);

-- Indexes
CREATE INDEX idx_order_payments_order_id ON public.order_payments USING btree (order_id);
CREATE INDEX idx_order_payments_payment_date ON public.order_payments USING btree (payment_date);
CREATE INDEX idx_order_payments_verification_status ON public.order_payments USING btree (verification_status);
CREATE INDEX idx_order_payments_created_by ON public.order_payments USING btree (created_by);
