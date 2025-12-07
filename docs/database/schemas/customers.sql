-- =====================================================
-- Table: customers
-- Generated: 2025-12-07 21:48:48
-- =====================================================

CREATE TABLE customers (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   customer_number text NOT NULL,   name text NOT NULL,   name_cn text,   type text DEFAULT 'Prospect'::text,   industry text,   country text NOT NULL,   city text,   address text,   website text,   tax_id text,   rating integer DEFAULT 0,   credit_limit numeric(15,2) DEFAULT 0,   payment_term text DEFAULT 'T/T'::text,   currency text DEFAULT 'CNY'::text,   email text,   phone text,   tags ARRAY DEFAULT '{}'::text[],   source text DEFAULT 'Other'::text,   notes text,   owner_id uuid,   created_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   short_name text ); 

ALTER TABLE customers ADD CONSTRAINT customers_pkey PRIMARY KEY (id);

ALTER TABLE customers ADD CONSTRAINT customers_customer_number_key UNIQUE (customer_number);

ALTER TABLE customers ADD CONSTRAINT customers_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE customers ADD CONSTRAINT customers_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

CREATE UNIQUE INDEX customers_customer_number_key ON public.customers USING btree (customer_number);
CREATE INDEX idx_customers_country ON public.customers USING btree (country);
CREATE INDEX idx_customers_created_at ON public.customers USING btree (created_at DESC);
CREATE INDEX idx_customers_industry ON public.customers USING btree (industry);
CREATE INDEX idx_customers_owner_id ON public.customers USING btree (owner_id);
CREATE INDEX idx_customers_rating ON public.customers USING btree (rating);
CREATE INDEX idx_customers_type ON public.customers USING btree (type);
CREATE INDEX idx_customers_short_name ON public.customers USING btree (short_name);

