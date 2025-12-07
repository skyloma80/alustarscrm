-- =====================================================
-- Table: supplier_bank_accounts
-- Generated: 2025-12-07 21:49:07
-- =====================================================

CREATE TABLE supplier_bank_accounts (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   supplier_id text NOT NULL,   bank_name text NOT NULL,   account_number text NOT NULL,   account_holder_name text,   swift_code text,   iban text,   currency text DEFAULT 'USD'::text,   is_primary boolean DEFAULT false,   notes text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE supplier_bank_accounts ADD CONSTRAINT supplier_bank_accounts_pkey PRIMARY KEY (id);

ALTER TABLE supplier_bank_accounts ADD CONSTRAINT supplier_bank_accounts_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_supplier_bank_accounts_is_primary ON public.supplier_bank_accounts USING btree (supplier_id, is_primary) WHERE (is_primary = true);
CREATE INDEX idx_supplier_bank_accounts_supplier_id ON public.supplier_bank_accounts USING btree (supplier_id);

