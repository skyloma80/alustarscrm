-- =====================================================
-- Table: logistics_providers
-- Generated: 2025-12-07 21:48:53
-- =====================================================

CREATE TABLE logistics_providers (   id uuid NOT NULL DEFAULT gen_random_uuid(),   company_name varchar(200) NOT NULL,   company_code varchar(50),   short_name varchar(100),   contact_person varchar(100),   contact_title varchar(50),   email varchar(200),   phone varchar(50),   mobile varchar(50),   wechat_id varchar(100),   address text,   website varchar(200),   service_types ARRAY DEFAULT '{}'::text[],   service_areas ARRAY DEFAULT '{}'::text[],   transport_modes ARRAY DEFAULT '{}'::text[],   has_own_fleet boolean DEFAULT false,   vehicle_types ARRAY DEFAULT '{}'::text[],   special_vehicles ARRAY DEFAULT '{}'::text[],   has_warehouse boolean DEFAULT false,   warehouse_area numeric(10,2),   warehouse_locations ARRAY DEFAULT '{}'::text[],   rating numeric(3,2),   review_count integer DEFAULT 0,   total_orders integer DEFAULT 0,   on_time_rate numeric(5,2),   payment_terms text,   credit_limit numeric(15,2),   status varchar(50) DEFAULT 'ACTIVE'::character varying,   is_preferred boolean DEFAULT false,   notes text,   tags ARRAY DEFAULT '{}'::text[],   metadata jsonb,   created_by uuid,   updated_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE logistics_providers ADD CONSTRAINT logistics_providers_pkey PRIMARY KEY (id);

ALTER TABLE logistics_providers ADD CONSTRAINT logistics_providers_company_code_key UNIQUE (company_code);

CREATE UNIQUE INDEX logistics_providers_company_code_key ON public.logistics_providers USING btree (company_code);
CREATE INDEX idx_logistics_providers_preferred ON public.logistics_providers USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_logistics_providers_rating ON public.logistics_providers USING btree (rating DESC);
CREATE INDEX idx_logistics_providers_service_types ON public.logistics_providers USING gin (service_types);
CREATE INDEX idx_logistics_providers_status ON public.logistics_providers USING btree (status);

