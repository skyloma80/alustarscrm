-- =====================================================
-- Table: freight_forwarders
-- Generated: 2025-12-07 21:48:50
-- =====================================================

CREATE TABLE freight_forwarders (   id uuid NOT NULL DEFAULT gen_random_uuid(),   company_name varchar(200) NOT NULL,   company_code varchar(50),   short_name varchar(100),   contact_person varchar(100),   contact_title varchar(50),   email varchar(200),   phone varchar(50),   mobile varchar(50),   wechat_id varchar(100),   address text,   website varchar(200),   license_number varchar(100),   nvocc_license varchar(100),   iata_code varchar(50),   fmc_license varchar(100),   transport_modes ARRAY DEFAULT '{}'::text[],   shipping_lines ARRAY DEFAULT '{}'::text[],   airlines ARRAY DEFAULT '{}'::text[],   service_routes ARRAY DEFAULT '{}'::text[],   main_ports ARRAY DEFAULT '{}'::text[],   has_port_agent boolean DEFAULT false,   has_customs_clearance boolean DEFAULT false,   has_warehouse boolean DEFAULT false,   warehouse_locations ARRAY DEFAULT '{}'::text[],   has_trucking boolean DEFAULT false,   has_insurance boolean DEFAULT false,   has_consolidation boolean DEFAULT false,   tracking_system_url varchar(200),   has_api boolean DEFAULT false,   rating numeric(3,2),   review_count integer DEFAULT 0,   total_shipments integer DEFAULT 0,   on_time_rate numeric(5,2),   payment_terms text,   credit_limit numeric(15,2),   status varchar(50) DEFAULT 'ACTIVE'::character varying,   is_preferred boolean DEFAULT false,   notes text,   tags ARRAY DEFAULT '{}'::text[],   metadata jsonb,   created_by uuid,   updated_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE freight_forwarders ADD CONSTRAINT freight_forwarders_pkey PRIMARY KEY (id);

ALTER TABLE freight_forwarders ADD CONSTRAINT freight_forwarders_company_code_key UNIQUE (company_code);

CREATE UNIQUE INDEX freight_forwarders_company_code_key ON public.freight_forwarders USING btree (company_code);
CREATE INDEX idx_freight_forwarders_modes ON public.freight_forwarders USING gin (transport_modes);
CREATE INDEX idx_freight_forwarders_preferred ON public.freight_forwarders USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_freight_forwarders_rating ON public.freight_forwarders USING btree (rating DESC);
CREATE INDEX idx_freight_forwarders_routes ON public.freight_forwarders USING gin (service_routes);
CREATE INDEX idx_freight_forwarders_status ON public.freight_forwarders USING btree (status);

