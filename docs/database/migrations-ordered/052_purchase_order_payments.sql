-- =====================================================
-- Migration: 052
-- Table: purchase_order_payments
-- Dependency Level: 5
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE purchase_order_payments (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  purchase_order_id TEXT NOT NULL,
  payment_type TEXT NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY'::text,
  payment_date DATE NOT NULL,
  payment_method TEXT,
  bank_name TEXT,
  account_number TEXT,
  transaction_reference TEXT,
  receipt_file_id TEXT,
  receipt_file_path TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending'::text,
  verified_by UUID,
  verified_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES users (id);

-- Indexes
CREATE INDEX idx_po_payments_po_id ON public.purchase_order_payments USING btree (purchase_order_id);
CREATE INDEX idx_po_payments_payment_date ON public.purchase_order_payments USING btree (payment_date);
CREATE INDEX idx_po_payments_verification_status ON public.purchase_order_payments USING btree (verification_status);
CREATE INDEX idx_po_payments_created_at ON public.purchase_order_payments USING btree (created_at);
