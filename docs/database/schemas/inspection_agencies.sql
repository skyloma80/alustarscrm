-- =====================================================
-- Table: inspection_agencies
-- Generated: 2025-12-07 21:48:51
-- =====================================================

CREATE TABLE inspection_agencies (   id uuid NOT NULL DEFAULT gen_random_uuid(),   agency_name varchar(200) NOT NULL,   agency_code varchar(50),   short_name varchar(100),   contact_person varchar(100),   contact_title varchar(50),   email varchar(200),   phone varchar(50),   mobile varchar(50),   wechat_id varchar(100),   address text,   website varchar(200),   certifications ARRAY DEFAULT '{}'::text[],   license_number varchar(100),   license_expire_date date,   inspection_types ARRAY DEFAULT '{}'::text[],   industry_focus ARRAY DEFAULT '{}'::text[],   test_capabilities ARRAY DEFAULT '{}'::text[],   service_countries ARRAY DEFAULT '{}'::text[],   service_cities ARRAY DEFAULT '{}'::text[],   has_lab boolean DEFAULT false,   lab_locations ARRAY DEFAULT '{}'::text[],   lab_certifications ARRAY DEFAULT '{}'::text[],   rating numeric(3,2),   review_count integer DEFAULT 0,   total_inspections integer DEFAULT 0,   pass_rate numeric(5,2),   typical_cost_range varchar(100),   payment_terms text,   status varchar(50) DEFAULT 'ACTIVE'::character varying,   is_preferred boolean DEFAULT false,   notes text,   tags ARRAY DEFAULT '{}'::text[],   metadata jsonb,   created_by uuid,   updated_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE inspection_agencies ADD CONSTRAINT inspection_agencies_pkey PRIMARY KEY (id);

ALTER TABLE inspection_agencies ADD CONSTRAINT inspection_agencies_agency_code_key UNIQUE (agency_code);

CREATE UNIQUE INDEX inspection_agencies_agency_code_key ON public.inspection_agencies USING btree (agency_code);
CREATE INDEX idx_inspection_agencies_industry ON public.inspection_agencies USING gin (industry_focus);
CREATE INDEX idx_inspection_agencies_preferred ON public.inspection_agencies USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_inspection_agencies_rating ON public.inspection_agencies USING btree (rating DESC);
CREATE INDEX idx_inspection_agencies_status ON public.inspection_agencies USING btree (status);
CREATE INDEX idx_inspection_agencies_types ON public.inspection_agencies USING gin (inspection_types);

