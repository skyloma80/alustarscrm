-- =====================================================
-- Table: suppliers
-- Generated: 2025-12-07 21:49:08
-- =====================================================

CREATE TABLE suppliers (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   supplier_number text NOT NULL,   name text NOT NULL,   name_cn text,   type text DEFAULT 'Manufacturer'::text,   country text NOT NULL,   city text,   address text,   website text,   tax_id text,   rating integer DEFAULT 0,   payment_term text DEFAULT 'T/T'::text,   currency text DEFAULT 'CNY'::text,   email text,   phone text,   tags ARRAY DEFAULT '{}'::text[],   notes text,   is_active boolean DEFAULT true,   business_registration_no text,   industry text,   review_count integer DEFAULT 0,   billing_address jsonb,   shipping_address jsonb,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   short_name text ); 

ALTER TABLE suppliers ADD CONSTRAINT suppliers_pkey PRIMARY KEY (id);

ALTER TABLE suppliers ADD CONSTRAINT suppliers_supplier_number_key UNIQUE (supplier_number);

CREATE UNIQUE INDEX suppliers_supplier_number_key ON public.suppliers USING btree (supplier_number);
CREATE INDEX idx_suppliers_country ON public.suppliers USING btree (country);
CREATE INDEX idx_suppliers_created_at ON public.suppliers USING btree (created_at DESC);
CREATE INDEX idx_suppliers_industry ON public.suppliers USING btree (industry);
CREATE INDEX idx_suppliers_is_active ON public.suppliers USING btree (is_active);
CREATE INDEX idx_suppliers_rating ON public.suppliers USING btree (rating);
CREATE INDEX idx_suppliers_type ON public.suppliers USING btree (type);
CREATE INDEX idx_suppliers_short_name ON public.suppliers USING btree (short_name);

