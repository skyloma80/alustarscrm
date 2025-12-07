-- =====================================================
-- Table: customs_brokers
-- Generated: 2025-12-07 21:48:48
-- =====================================================

CREATE TABLE customs_brokers (   id uuid NOT NULL DEFAULT gen_random_uuid(),   broker_name varchar(200) NOT NULL,   broker_code varchar(50),   short_name varchar(100),   contact_person varchar(100),   contact_title varchar(50),   email varchar(200),   phone varchar(50),   mobile varchar(50),   wechat_id varchar(100),   address text,   website varchar(200),   customs_code varchar(100),   license_number varchar(100),   license_expire_date date,   aeo_certification varchar(50),   service_ports ARRAY DEFAULT '{}'::text[],   service_types ARRAY DEFAULT '{}'::text[],   licensed_products ARRAY DEFAULT '{}'::text[],   special_capabilities ARRAY DEFAULT '{}'::text[],   has_inspection_service boolean DEFAULT false,   has_fumigation_service boolean DEFAULT false,   has_eport boolean DEFAULT false,   has_customs_system boolean DEFAULT false,   rating numeric(3,2),   review_count integer DEFAULT 0,   total_declarations integer DEFAULT 0,   clearance_time_avg integer,   typical_fee_range varchar(100),   payment_terms text,   status varchar(50) DEFAULT 'ACTIVE'::character varying,   is_preferred boolean DEFAULT false,   notes text,   tags ARRAY DEFAULT '{}'::text[],   metadata jsonb,   created_by uuid,   updated_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE customs_brokers ADD CONSTRAINT customs_brokers_pkey PRIMARY KEY (id);

ALTER TABLE customs_brokers ADD CONSTRAINT customs_brokers_broker_code_key UNIQUE (broker_code);

CREATE UNIQUE INDEX customs_brokers_broker_code_key ON public.customs_brokers USING btree (broker_code);
CREATE INDEX idx_customs_brokers_ports ON public.customs_brokers USING gin (service_ports);
CREATE INDEX idx_customs_brokers_preferred ON public.customs_brokers USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_customs_brokers_rating ON public.customs_brokers USING btree (rating DESC);
CREATE INDEX idx_customs_brokers_status ON public.customs_brokers USING btree (status);

