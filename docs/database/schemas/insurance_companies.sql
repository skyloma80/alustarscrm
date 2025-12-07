-- =====================================================
-- Table: insurance_companies
-- Generated: 2025-12-07 21:48:52
-- =====================================================

CREATE TABLE insurance_companies (   id uuid NOT NULL DEFAULT gen_random_uuid(),   company_name varchar(200) NOT NULL,   company_code varchar(50),   short_name varchar(100),   contact_person varchar(100),   contact_title varchar(50),   email varchar(200),   phone varchar(50),   mobile varchar(50),   wechat_id varchar(100),   address text,   website varchar(200),   license_number varchar(100),   registration_capital numeric(15,2),   solvency_ratio numeric(5,2),   insurance_types ARRAY DEFAULT '{}'::text[],   coverage_types ARRAY DEFAULT '{}'::text[],   coverage_areas ARRAY DEFAULT '{}'::text[],   max_coverage_amount numeric(15,2),   min_premium numeric(10,2),   typical_premium_rate varchar(50),   claim_settlement_period integer,   claim_settlement_rate numeric(5,2),   rating numeric(3,2),   review_count integer DEFAULT 0,   total_policies integer DEFAULT 0,   payment_terms text,   status varchar(50) DEFAULT 'ACTIVE'::character varying,   is_preferred boolean DEFAULT false,   notes text,   tags ARRAY DEFAULT '{}'::text[],   metadata jsonb,   created_by uuid,   updated_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE insurance_companies ADD CONSTRAINT insurance_companies_pkey PRIMARY KEY (id);

ALTER TABLE insurance_companies ADD CONSTRAINT insurance_companies_company_code_key UNIQUE (company_code);

CREATE UNIQUE INDEX insurance_companies_company_code_key ON public.insurance_companies USING btree (company_code);
CREATE INDEX idx_insurance_companies_preferred ON public.insurance_companies USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_insurance_companies_rating ON public.insurance_companies USING btree (rating DESC);
CREATE INDEX idx_insurance_companies_status ON public.insurance_companies USING btree (status);
CREATE INDEX idx_insurance_companies_types ON public.insurance_companies USING gin (insurance_types);

