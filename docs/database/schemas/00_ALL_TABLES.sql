-- =====================================================
-- All Tables Schema Summary
-- Generated: 2025-12-07 21:49:09
-- Total Tables: 53
-- =====================================================

-- =====================================================
-- Table: app_config
-- Generated: 2025-12-07 21:48:46
-- =====================================================

CREATE TABLE app_config (   id uuid NOT NULL DEFAULT gen_random_uuid(),   config_key varchar(100) NOT NULL,   config_name varchar(200) NOT NULL,   config_description text,   config_value jsonb NOT NULL,   config_type varchar(50) NOT NULL,   config_group varchar(50),   is_active boolean DEFAULT true,   is_required boolean DEFAULT false,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   updated_by uuid ); 

ALTER TABLE app_config ADD CONSTRAINT app_config_pkey PRIMARY KEY (id);

ALTER TABLE app_config ADD CONSTRAINT app_config_config_key_key UNIQUE (config_key);

ALTER TABLE app_config ADD CONSTRAINT app_config_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES users (id);

CREATE UNIQUE INDEX app_config_config_key_key ON public.app_config USING btree (config_key);
CREATE INDEX idx_app_config_key ON public.app_config USING btree (config_key);
CREATE INDEX idx_app_config_type ON public.app_config USING btree (config_type);
CREATE INDEX idx_app_config_active ON public.app_config USING btree (is_active);



-- =====================================================
-- Table: audit_logs
-- Generated: 2025-12-07 21:48:46
-- =====================================================

CREATE TABLE audit_logs (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   table_name text NOT NULL,   record_id text NOT NULL,   action text NOT NULL,   old_data jsonb,   new_data jsonb,   changed_fields ARRAY,   user_id uuid,   user_email text,   ip_address text,   user_agent text,   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);

ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id);

CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at DESC);
CREATE INDEX idx_audit_logs_record_id ON public.audit_logs USING btree (record_id);
CREATE INDEX idx_audit_logs_table_name ON public.audit_logs USING btree (table_name);
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);



-- =====================================================
-- Table: certifications
-- Generated: 2025-12-07 21:48:47
-- =====================================================

CREATE TABLE certifications (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   code text NOT NULL,   name text NOT NULL,   name_cn text NOT NULL,   issuer text,   description text,   is_active boolean DEFAULT true,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE certifications ADD CONSTRAINT certifications_pkey PRIMARY KEY (id);

ALTER TABLE certifications ADD CONSTRAINT certifications_code_key UNIQUE (code);

CREATE UNIQUE INDEX certifications_code_key ON public.certifications USING btree (code);



-- =====================================================
-- Table: customer_contacts
-- Generated: 2025-12-07 21:48:47
-- =====================================================

CREATE TABLE customer_contacts (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   customer_id text NOT NULL,   name text NOT NULL,   position text,   department text,   email text NOT NULL,   phone text,   mobile text,   wechat text,   whatsapp text,   is_primary boolean DEFAULT false,   notes text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE customer_contacts ADD CONSTRAINT customer_contacts_pkey PRIMARY KEY (id);

ALTER TABLE customer_contacts ADD CONSTRAINT customer_contacts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);

CREATE INDEX idx_customer_contacts_customer_id ON public.customer_contacts USING btree (customer_id);
CREATE INDEX idx_customer_contacts_email ON public.customer_contacts USING btree (email);
CREATE INDEX idx_customer_contacts_is_primary ON public.customer_contacts USING btree (customer_id, is_primary);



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



-- =====================================================
-- Table: customs_clearance
-- Generated: 2025-12-07 21:48:49
-- =====================================================

CREATE TABLE customs_clearance (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   shipment_id text NOT NULL,   customs_declaration_number text,   customs_date date,   customs_office text,   customs_broker text,   commercial_invoice_number text,   status text NOT NULL DEFAULT 'preparing'::text,   submitted_at timestamp with time zone,   cleared_at timestamp with time zone,   documents jsonb,   notes text,   created_by text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   updated_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_pkey PRIMARY KEY (id);

ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_shipment_id_fkey FOREIGN KEY (shipment_id) REFERENCES shipments (id);

CREATE INDEX idx_customs_clearance_shipment_id ON public.customs_clearance USING btree (shipment_id);
CREATE INDEX idx_customs_clearance_status ON public.customs_clearance USING btree (status);
CREATE INDEX idx_customs_clearance_customs_date ON public.customs_clearance USING btree (customs_date);
CREATE UNIQUE INDEX idx_customs_clearance_shipment ON public.customs_clearance USING btree (shipment_id);



-- =====================================================
-- Table: document_processing_jobs
-- Generated: 2025-12-07 21:48:49
-- =====================================================

CREATE TABLE document_processing_jobs (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   job_number text NOT NULL,   project_id text,   file_ids ARRAY NOT NULL,   agent_name text NOT NULL,   agent_version text DEFAULT '1.0.0'::text,   processing_config jsonb DEFAULT '{}'::jsonb,   status text DEFAULT 'pending'::text,   progress integer DEFAULT 0,   total_files_processed integer DEFAULT 0,   successful_extractions integer DEFAULT 0,   failed_extractions integer DEFAULT 0,   total_records_created integer DEFAULT 0,   total_records_updated integer DEFAULT 0,   processing_summary jsonb DEFAULT '{}'::jsonb,   error_details jsonb DEFAULT '{}'::jsonb,   execution_logs ARRAY,   started_by uuid NOT NULL,   started_at timestamp with time zone DEFAULT now(),   completed_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_pkey PRIMARY KEY (id);

ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_job_number_key UNIQUE (job_number);

ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_started_by_fkey FOREIGN KEY (started_by) REFERENCES users (id);

CREATE UNIQUE INDEX document_processing_jobs_job_number_key ON public.document_processing_jobs USING btree (job_number);
CREATE INDEX idx_document_processing_jobs_agent_name ON public.document_processing_jobs USING btree (agent_name);
CREATE INDEX idx_document_processing_jobs_config ON public.document_processing_jobs USING gin (processing_config);
CREATE INDEX idx_document_processing_jobs_project_id ON public.document_processing_jobs USING btree (project_id);
CREATE INDEX idx_document_processing_jobs_started_at ON public.document_processing_jobs USING btree (started_at DESC);
CREATE INDEX idx_document_processing_jobs_started_by ON public.document_processing_jobs USING btree (started_by);
CREATE INDEX idx_document_processing_jobs_status ON public.document_processing_jobs USING btree (status);



-- =====================================================
-- Table: extracted_records
-- Generated: 2025-12-07 21:48:49
-- =====================================================

CREATE TABLE extracted_records (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   job_id text NOT NULL,   source_file_id text NOT NULL,   source_location text,   extraction_method text NOT NULL,   record_type text NOT NULL,   raw_data jsonb NOT NULL,   mapped_data jsonb,   confidence_score numeric(5,2) DEFAULT 0,   validation_status text DEFAULT 'pending'::text,   validation_errors ARRAY,   ai_suggestions jsonb,   processing_status text DEFAULT 'pending'::text,   target_table text,   target_record_id text,   user_reviewed boolean DEFAULT false,   user_approved boolean DEFAULT false,   user_feedback text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_pkey PRIMARY KEY (id);

ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_job_id_fkey FOREIGN KEY (job_id) REFERENCES document_processing_jobs (id);
ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_source_file_id_fkey FOREIGN KEY (source_file_id) REFERENCES files (id);

CREATE INDEX idx_extracted_records_job_id ON public.extracted_records USING btree (job_id);
CREATE INDEX idx_extracted_records_mapped_data ON public.extracted_records USING gin (mapped_data);
CREATE INDEX idx_extracted_records_processing_status ON public.extracted_records USING btree (processing_status);
CREATE INDEX idx_extracted_records_raw_data ON public.extracted_records USING gin (raw_data);
CREATE INDEX idx_extracted_records_record_type ON public.extracted_records USING btree (record_type);
CREATE INDEX idx_extracted_records_source_file_id ON public.extracted_records USING btree (source_file_id);
CREATE INDEX idx_extracted_records_user_reviewed ON public.extracted_records USING btree (user_reviewed);
CREATE INDEX idx_extracted_records_validation_status ON public.extracted_records USING btree (validation_status);



-- =====================================================
-- Table: files
-- Generated: 2025-12-07 21:48:50
-- =====================================================

CREATE TABLE files (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   name text NOT NULL,   path text NOT NULL,   size integer NOT NULL,   type text NOT NULL,   tags ARRAY DEFAULT '{}'::text[],   scope text NOT NULL,   ref_id text,   uploaded_by uuid NOT NULL,   document_type text DEFAULT 'general'::text,   analysis_metadata jsonb DEFAULT '{}'::jsonb,   created_at timestamp with time zone DEFAULT now(),   created_by uuid,   category text ); 

ALTER TABLE files ADD CONSTRAINT files_pkey PRIMARY KEY (id);

ALTER TABLE files ADD CONSTRAINT files_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE files ADD CONSTRAINT files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES users (id);

CREATE INDEX idx_files_analysis_metadata ON public.files USING gin (analysis_metadata);
CREATE INDEX idx_files_created_at ON public.files USING btree (created_at DESC);
CREATE INDEX idx_files_document_type ON public.files USING btree (document_type);
CREATE INDEX idx_files_scope_ref_id ON public.files USING btree (scope, ref_id);
CREATE INDEX idx_files_uploaded_by ON public.files USING btree (uploaded_by);
CREATE INDEX idx_files_created_by ON public.files USING btree (created_by);
CREATE INDEX idx_files_category ON public.files USING btree (category);
CREATE INDEX idx_files_scope_category ON public.files USING btree (scope, category);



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



-- =====================================================
-- Table: incoterm_cost_templates
-- Generated: 2025-12-07 21:48:51
-- =====================================================

CREATE TABLE incoterm_cost_templates (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   incoterm_code text NOT NULL,   cost_items jsonb NOT NULL,   display_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE incoterm_cost_templates ADD CONSTRAINT incoterm_cost_templates_pkey PRIMARY KEY (id);

ALTER TABLE incoterm_cost_templates ADD CONSTRAINT incoterm_cost_templates_code_key UNIQUE (incoterm_code);

CREATE UNIQUE INDEX incoterm_cost_templates_code_key ON public.incoterm_cost_templates USING btree (incoterm_code);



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



-- =====================================================
-- Table: invoices
-- Generated: 2025-12-07 21:48:52
-- =====================================================

CREATE TABLE invoices (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   invoice_type text NOT NULL,   invoice_number text NOT NULL,   order_id text NOT NULL,   shipment_id text,   invoice_date date NOT NULL,   due_date date,   customer_info jsonb NOT NULL,   items jsonb NOT NULL,   subtotal numeric(15,2) NOT NULL,   tax_amount numeric(15,2) DEFAULT 0,   total_amount numeric(15,2) NOT NULL,   currency text NOT NULL DEFAULT 'USD'::text,   payment_terms text,   incoterm text,   delivery_terms text,   status text NOT NULL DEFAULT 'draft'::text,   file_path text,   notes text,   created_by text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   updated_at timestamp with time zone NOT NULL DEFAULT now(),   additional_charges jsonb,   additional_amount numeric(15,2) DEFAULT 0,   document_path text,   document_url text ); 

ALTER TABLE invoices ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);

ALTER TABLE invoices ADD CONSTRAINT invoices_invoice_number_key UNIQUE (invoice_number);

ALTER TABLE invoices ADD CONSTRAINT invoices_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE invoices ADD CONSTRAINT invoices_shipment_id_fkey FOREIGN KEY (shipment_id) REFERENCES shipments (id);

CREATE UNIQUE INDEX invoices_invoice_number_key ON public.invoices USING btree (invoice_number);
CREATE INDEX idx_invoices_order_id ON public.invoices USING btree (order_id);
CREATE INDEX idx_invoices_shipment_id ON public.invoices USING btree (shipment_id);
CREATE INDEX idx_invoices_invoice_type ON public.invoices USING btree (invoice_type);
CREATE INDEX idx_invoices_invoice_number ON public.invoices USING btree (invoice_number);
CREATE INDEX idx_invoices_invoice_date ON public.invoices USING btree (invoice_date);



-- =====================================================
-- Table: leads
-- Generated: 2025-12-07 21:48:53
-- =====================================================

CREATE TABLE leads (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   lead_number text NOT NULL,   company_name text NOT NULL,   contact_name text NOT NULL,   email text NOT NULL,   phone text,   country text NOT NULL,   industry text,   source text DEFAULT 'Other'::text,   status text DEFAULT 'New'::text,   score integer DEFAULT 0,   notes text,   owner_id uuid NOT NULL,   converted boolean DEFAULT false,   converted_to_customer_id text,   converted_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE leads ADD CONSTRAINT leads_pkey PRIMARY KEY (id);

ALTER TABLE leads ADD CONSTRAINT leads_lead_number_key UNIQUE (lead_number);

ALTER TABLE leads ADD CONSTRAINT leads_converted_to_customer_id_fkey FOREIGN KEY (converted_to_customer_id) REFERENCES customers (id);
ALTER TABLE leads ADD CONSTRAINT leads_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

CREATE UNIQUE INDEX leads_lead_number_key ON public.leads USING btree (lead_number);
CREATE INDEX idx_leads_converted ON public.leads USING btree (converted);
CREATE INDEX idx_leads_country ON public.leads USING btree (country);
CREATE INDEX idx_leads_created_at ON public.leads USING btree (created_at DESC);
CREATE INDEX idx_leads_industry ON public.leads USING btree (industry);
CREATE INDEX idx_leads_owner_id ON public.leads USING btree (owner_id);
CREATE INDEX idx_leads_status ON public.leads USING btree (status);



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



-- =====================================================
-- Table: order_cost_allocations
-- Generated: 2025-12-07 21:48:54
-- =====================================================

CREATE TABLE order_cost_allocations (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_id text NOT NULL,   quotation_id text,   order_item_id text,   product_id text,   product_name text NOT NULL,   sku text,   part_number text,   quantity numeric(15,3) NOT NULL,   product_cost numeric(15,2) NOT NULL,   domestic_transport_allocated numeric(15,2) DEFAULT 0,   customs_clearance_allocated numeric(15,2) DEFAULT 0,   port_charges_allocated numeric(15,2) DEFAULT 0,   inspection_allocated numeric(15,2) DEFAULT 0,   international_freight_allocated numeric(15,2) DEFAULT 0,   insurance_allocated numeric(15,2) DEFAULT 0,   import_duty_allocated numeric(15,2) DEFAULT 0,   destination_clearance_allocated numeric(15,2) DEFAULT 0,   destination_transport_allocated numeric(15,2) DEFAULT 0,   allocation_method text,   allocation_ratio numeric(10,6),   total_cost_per_unit numeric(15,2),   selling_price_per_unit numeric(15,2),   profit_margin numeric(5,2),   currency text DEFAULT 'CNY'::text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE order_cost_allocations ADD CONSTRAINT order_cost_allocations_pkey PRIMARY KEY (id);

ALTER TABLE order_cost_allocations ADD CONSTRAINT order_cost_allocations_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

CREATE INDEX idx_order_cost_allocations_order_id ON public.order_cost_allocations USING btree (order_id);
CREATE INDEX idx_order_cost_allocations_quotation_id ON public.order_cost_allocations USING btree (quotation_id);
CREATE INDEX idx_order_cost_allocations_product_id ON public.order_cost_allocations USING btree (product_id);
CREATE INDEX idx_order_cost_allocations_sku ON public.order_cost_allocations USING btree (sku);



-- =====================================================
-- Table: order_document_requirements
-- Generated: 2025-12-07 21:48:54
-- =====================================================

CREATE TABLE order_document_requirements (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_status text NOT NULL,   document_type text NOT NULL,   document_name text NOT NULL,   is_required boolean NOT NULL DEFAULT false,   sort_order integer DEFAULT 0,   description text,   created_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE order_document_requirements ADD CONSTRAINT order_document_requirements_pkey PRIMARY KEY (id);

CREATE UNIQUE INDEX idx_order_doc_req_unique ON public.order_document_requirements USING btree (order_status, document_type);



-- =====================================================
-- Table: order_items
-- Generated: 2025-12-07 21:48:54
-- =====================================================

CREATE TABLE order_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_id text NOT NULL,   product_id text,   product_name text NOT NULL,   description text,   quantity numeric(15,3) NOT NULL,   unit text DEFAULT 'pcs'::text,   unit_price numeric(15,2) NOT NULL,   subtotal numeric(15,2) NOT NULL,   notes text,   created_at timestamp with time zone DEFAULT now(),   product_name_cn text,   sku text,   part_number text,   currency text DEFAULT 'CNY'::text,   sort_order integer DEFAULT 0,   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE order_items ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);

ALTER TABLE order_items ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE order_items ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);

CREATE INDEX idx_order_items_order_id ON public.order_items USING btree (order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items USING btree (product_id);
CREATE INDEX idx_order_items_sku ON public.order_items USING btree (sku);



-- =====================================================
-- Table: order_payments
-- Generated: 2025-12-07 21:48:55
-- =====================================================

CREATE TABLE order_payments (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_id text NOT NULL,   payment_type text NOT NULL,   amount numeric(15,2) NOT NULL,   currency text NOT NULL DEFAULT 'USD'::text,   payment_date date NOT NULL,   payment_method text,   bank_reference text,   receiving_bank text,   receipt_files jsonb,   verification_status text NOT NULL DEFAULT 'pending'::text,   verified_by text,   verified_at timestamp with time zone,   notes text,   created_by text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   updated_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE order_payments ADD CONSTRAINT order_payments_pkey PRIMARY KEY (id);

ALTER TABLE order_payments ADD CONSTRAINT order_payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

CREATE INDEX idx_order_payments_order_id ON public.order_payments USING btree (order_id);
CREATE INDEX idx_order_payments_payment_date ON public.order_payments USING btree (payment_date);
CREATE INDEX idx_order_payments_verification_status ON public.order_payments USING btree (verification_status);



-- =====================================================
-- Table: orders
-- Generated: 2025-12-07 21:48:55
-- =====================================================

CREATE TABLE orders (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_number text NOT NULL,   project_id text NOT NULL,   customer_id text NOT NULL,   customer_name text NOT NULL,   quotation_id text,   status text DEFAULT 'Confirmed'::text,   currency text DEFAULT 'CNY'::text,   exchange_rate numeric(10,4) DEFAULT 1.0,   incoterm text DEFAULT 'FOB'::text,   port_of_loading text,   port_of_destination text,   shipping_method text,   payment_term text DEFAULT 'T/T'::text,   total_amount numeric(15,2) NOT NULL,   paid_amount numeric(15,2) DEFAULT 0,   notes text,   created_by uuid NOT NULL,   order_date timestamp with time zone DEFAULT now(),   expected_delivery_date timestamp with time zone,   actual_delivery_date timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   business_model text DEFAULT 'trading'::text ); 

ALTER TABLE orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id);

ALTER TABLE orders ADD CONSTRAINT orders_order_number_key UNIQUE (order_number);

ALTER TABLE orders ADD CONSTRAINT orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE orders ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE orders ADD CONSTRAINT orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE orders ADD CONSTRAINT orders_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

CREATE UNIQUE INDEX orders_order_number_key ON public.orders USING btree (order_number);
CREATE INDEX idx_orders_created_by ON public.orders USING btree (created_by);
CREATE INDEX idx_orders_customer_id ON public.orders USING btree (customer_id);
CREATE INDEX idx_orders_expected_delivery_date ON public.orders USING btree (expected_delivery_date);
CREATE INDEX idx_orders_order_date ON public.orders USING btree (order_date DESC);
CREATE INDEX idx_orders_project_id ON public.orders USING btree (project_id);
CREATE INDEX idx_orders_quotation_id ON public.orders USING btree (quotation_id);
CREATE INDEX idx_orders_status ON public.orders USING btree (status);
CREATE INDEX idx_orders_incoterm ON public.orders USING btree (incoterm);
CREATE INDEX idx_orders_payment_term ON public.orders USING btree (payment_term);



-- =====================================================
-- Table: payment_terms
-- Generated: 2025-12-07 21:48:56
-- =====================================================

CREATE TABLE payment_terms (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   code text NOT NULL,   name text NOT NULL,   name_cn text NOT NULL,   type text NOT NULL,   days integer,   description text,   is_active boolean DEFAULT true,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE payment_terms ADD CONSTRAINT payment_terms_pkey PRIMARY KEY (id);

ALTER TABLE payment_terms ADD CONSTRAINT payment_terms_code_key UNIQUE (code);

CREATE UNIQUE INDEX payment_terms_code_key ON public.payment_terms USING btree (code);



-- =====================================================
-- Table: ports
-- Generated: 2025-12-07 21:48:56
-- =====================================================

CREATE TABLE ports (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   code text NOT NULL,   name text NOT NULL,   name_cn text NOT NULL,   country text NOT NULL,   country_cn text NOT NULL,   city text,   type text NOT NULL,   is_active boolean DEFAULT true,   sort_order integer DEFAULT 0,   description text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE ports ADD CONSTRAINT ports_pkey PRIMARY KEY (id);

ALTER TABLE ports ADD CONSTRAINT ports_code_key UNIQUE (code);

CREATE UNIQUE INDEX ports_code_key ON public.ports USING btree (code);



-- =====================================================
-- Table: product_categories
-- Generated: 2025-12-07 21:48:56
-- =====================================================

CREATE TABLE product_categories (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   name text NOT NULL,   name_cn text,   description text,   parent_id text,   sort_order integer DEFAULT 0,   is_active boolean DEFAULT true,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE product_categories ADD CONSTRAINT product_categories_pkey PRIMARY KEY (id);

ALTER TABLE product_categories ADD CONSTRAINT product_categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES product_categories (id);

CREATE INDEX idx_product_categories_is_active ON public.product_categories USING btree (is_active);
CREATE INDEX idx_product_categories_parent_id ON public.product_categories USING btree (parent_id);
CREATE INDEX idx_product_categories_sort_order ON public.product_categories USING btree (sort_order);



-- =====================================================
-- Table: product_cost_history
-- Generated: 2025-12-07 21:48:57
-- =====================================================

CREATE TABLE product_cost_history (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   product_id text,   supplier_id text,   purchase_order_id text,   purchase_order_item_id text,   unit_cost numeric(15,2) NOT NULL,   currency text NOT NULL DEFAULT 'CNY'::text,   quantity integer NOT NULL,   total_cost numeric(15,2) NOT NULL,   tax_included boolean DEFAULT true,   tax_rate numeric(5,2),   cost_without_tax numeric(15,2),   order_date timestamp with time zone NOT NULL,   incoterm text,   lead_time_days integer,   is_active boolean DEFAULT true,   notes text,   created_by uuid NOT NULL,   created_at timestamp with time zone NOT NULL DEFAULT now(),   product_sku text,   product_name text ); 

ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_pkey PRIMARY KEY (id);

ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_product_cost_history_supplier_product ON public.product_cost_history USING btree (supplier_id, product_id);
CREATE INDEX idx_product_cost_history_order_date ON public.product_cost_history USING btree (order_date DESC);
CREATE INDEX idx_product_cost_history_purchase_order ON public.product_cost_history USING btree (purchase_order_id);
CREATE UNIQUE INDEX idx_product_cost_history_sku_active_unique ON public.product_cost_history USING btree (product_sku) WHERE ((is_active = true) AND (product_sku IS NOT NULL));
CREATE INDEX idx_product_cost_history_sku_active ON public.product_cost_history USING btree (product_sku, is_active, order_date DESC) WHERE (is_active = true);
CREATE INDEX idx_product_cost_history_sku ON public.product_cost_history USING btree (product_sku);
CREATE INDEX idx_product_cost_history_supplier_sku ON public.product_cost_history USING btree (supplier_id, product_sku, order_date DESC);



-- =====================================================
-- Table: products
-- Generated: 2025-12-07 21:48:57
-- =====================================================

CREATE TABLE products (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   sku text NOT NULL,   part_number text,   name text NOT NULL,   name_cn text,   description text,   description_cn text,   category_id text,   project_id text,   supplier_id text,   specs jsonb,   unit text DEFAULT 'pcs'::text,   moq integer DEFAULT 1,   price_with_tax numeric(15,2),   price_without_tax numeric(15,2),   tax_refund_rate numeric(5,2),   currency text DEFAULT 'CNY'::text,   packaging_info text,   weight numeric(15,3),   volume numeric(15,3),   images ARRAY DEFAULT '{}'::text[],   attachments ARRAY DEFAULT '{}'::text[],   hs_code text,   tags ARRAY DEFAULT '{}'::text[],   status text DEFAULT 'Active'::text,   notes text,   ai_status text DEFAULT 'none'::text,   ai_result jsonb DEFAULT '{}'::jsonb,   excel_sheets jsonb DEFAULT '{}'::jsonb,   excel_rows integer,   excel_columns integer,   excel_has_headers boolean,   extraction_metadata jsonb DEFAULT '{}'::jsonb,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE products ADD CONSTRAINT products_pkey PRIMARY KEY (id);

ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);

ALTER TABLE products ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES product_categories (id);
ALTER TABLE products ADD CONSTRAINT products_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE products ADD CONSTRAINT products_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE UNIQUE INDEX products_sku_key ON public.products USING btree (sku);
CREATE INDEX idx_products_ai_result ON public.products USING gin (ai_result);
CREATE INDEX idx_products_ai_status ON public.products USING btree (ai_status);
CREATE INDEX idx_products_category_id ON public.products USING btree (category_id);
CREATE INDEX idx_products_created_at ON public.products USING btree (created_at DESC);
CREATE INDEX idx_products_excel_sheets ON public.products USING gin (excel_sheets);
CREATE INDEX idx_products_extraction_metadata ON public.products USING gin (extraction_metadata);
CREATE INDEX idx_products_hs_code ON public.products USING btree (hs_code);
CREATE INDEX idx_products_project_id ON public.products USING btree (project_id);
CREATE INDEX idx_products_sku ON public.products USING btree (sku);
CREATE INDEX idx_products_specs ON public.products USING gin (specs);
CREATE INDEX idx_products_status ON public.products USING btree (status);
CREATE INDEX idx_products_supplier_id ON public.products USING btree (supplier_id);



-- =====================================================
-- Table: products_projects
-- Generated: 2025-12-07 21:48:58
-- =====================================================

CREATE TABLE products_projects (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   product_id text NOT NULL,   project_id text NOT NULL,   added_by uuid,   added_at timestamp with time zone DEFAULT now(),   notes text,   selected_quotation_item_id text,   selected_supplier_id text,   estimated_cost numeric(15,2),   cost_source text,   cost_updated_at timestamp with time zone,   cost_currency text DEFAULT 'USD'::text,   exchange_rate numeric(10,4) DEFAULT 1.0,   cost_notes text ); 

ALTER TABLE products_projects ADD CONSTRAINT products_projects_pkey PRIMARY KEY (id);

ALTER TABLE products_projects ADD CONSTRAINT products_projects_product_id_project_id_key UNIQUE (product_id, project_id);

ALTER TABLE products_projects ADD CONSTRAINT products_projects_added_by_fkey FOREIGN KEY (added_by) REFERENCES users (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_selected_quotation_item_id_fkey FOREIGN KEY (selected_quotation_item_id) REFERENCES rfq_quotation_items (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_selected_supplier_id_fkey FOREIGN KEY (selected_supplier_id) REFERENCES suppliers (id);

CREATE UNIQUE INDEX products_projects_product_id_project_id_key ON public.products_projects USING btree (product_id, project_id);
CREATE INDEX idx_products_projects_added_by ON public.products_projects USING btree (added_by);
CREATE INDEX idx_products_projects_cost_source ON public.products_projects USING btree (cost_source);
CREATE INDEX idx_products_projects_estimated_cost ON public.products_projects USING btree (estimated_cost) WHERE (estimated_cost IS NOT NULL);
CREATE INDEX idx_products_projects_product_id ON public.products_projects USING btree (product_id);
CREATE INDEX idx_products_projects_project_id ON public.products_projects USING btree (project_id);
CREATE INDEX idx_products_projects_quotation_item ON public.products_projects USING btree (selected_quotation_item_id) WHERE (selected_quotation_item_id IS NOT NULL);
CREATE INDEX idx_products_projects_supplier ON public.products_projects USING btree (selected_supplier_id) WHERE (selected_supplier_id IS NOT NULL);



-- =====================================================
-- Table: projects
-- Generated: 2025-12-07 21:48:58
-- =====================================================

CREATE TABLE projects (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   project_number text NOT NULL,   name text NOT NULL,   customer_id text NOT NULL,   customer_name text NOT NULL,   type text DEFAULT 'Standard'::text,   status text DEFAULT 'Lead'::text,   stage text DEFAULT 'Inquiry'::text,   priority text DEFAULT 'Normal'::text,   incoterm text DEFAULT 'FOB'::text,   port_of_loading text,   port_of_destination text,   currency text DEFAULT 'CNY'::text,   exchange_rate numeric(10,4) DEFAULT 1.0,   estimated_value numeric(15,2) DEFAULT 0,   probability integer DEFAULT 0,   tags ARRAY DEFAULT '{}'::text[],   notes text,   owner_id uuid NOT NULL,   created_by uuid NOT NULL,   expected_close_date timestamp with time zone,   closed_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE projects ADD CONSTRAINT projects_pkey PRIMARY KEY (id);

ALTER TABLE projects ADD CONSTRAINT projects_project_number_key UNIQUE (project_number);

ALTER TABLE projects ADD CONSTRAINT projects_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE projects ADD CONSTRAINT projects_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE projects ADD CONSTRAINT projects_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

CREATE UNIQUE INDEX projects_project_number_key ON public.projects USING btree (project_number);
CREATE INDEX idx_projects_created_at ON public.projects USING btree (created_at DESC);
CREATE INDEX idx_projects_created_by ON public.projects USING btree (created_by);
CREATE INDEX idx_projects_customer_id ON public.projects USING btree (customer_id);
CREATE INDEX idx_projects_estimated_value ON public.projects USING btree (estimated_value DESC);
CREATE INDEX idx_projects_expected_close_date ON public.projects USING btree (expected_close_date);
CREATE INDEX idx_projects_owner_id ON public.projects USING btree (owner_id);
CREATE INDEX idx_projects_priority ON public.projects USING btree (priority);
CREATE INDEX idx_projects_probability ON public.projects USING btree (probability DESC);
CREATE INDEX idx_projects_stage ON public.projects USING btree (stage);
CREATE INDEX idx_projects_status ON public.projects USING btree (status);
CREATE INDEX idx_projects_type ON public.projects USING btree (type);
CREATE INDEX idx_projects_name_trgm ON public.projects USING gin (name gin_trgm_ops);
CREATE INDEX idx_projects_customer_name_trgm ON public.projects USING gin (customer_name gin_trgm_ops);
CREATE INDEX idx_projects_project_number_trgm ON public.projects USING gin (project_number gin_trgm_ops);
CREATE INDEX idx_projects_status_created_at ON public.projects USING btree (status, created_at DESC);
CREATE INDEX idx_projects_stage_created_at ON public.projects USING btree (stage, created_at DESC);



-- =====================================================
-- Table: purchase_order_items
-- Generated: 2025-12-07 21:48:58
-- =====================================================

CREATE TABLE purchase_order_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   purchase_order_id text NOT NULL,   product_id text,   product_name text NOT NULL,   sku text,   quantity integer NOT NULL DEFAULT 1,   unit text DEFAULT 'pcs'::text,   unit_cost numeric(15,2) NOT NULL,   total numeric(15,2) NOT NULL,   notes text,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   part_number text ); 

ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id);

ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);

CREATE INDEX idx_purchase_order_items_product_id ON public.purchase_order_items USING btree (product_id);
CREATE INDEX idx_purchase_order_items_purchase_order_id ON public.purchase_order_items USING btree (purchase_order_id);
CREATE INDEX idx_purchase_order_items_sort_order ON public.purchase_order_items USING btree (purchase_order_id, sort_order);
CREATE INDEX idx_purchase_order_items_part_number ON public.purchase_order_items USING btree (part_number) WHERE (part_number IS NOT NULL);



-- =====================================================
-- Table: purchase_order_payments
-- Generated: 2025-12-07 21:48:59
-- =====================================================

CREATE TABLE purchase_order_payments (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   purchase_order_id text NOT NULL,   payment_type text NOT NULL,   amount numeric(15,2) NOT NULL,   currency text NOT NULL DEFAULT 'CNY'::text,   payment_date date NOT NULL,   payment_method text,   bank_name text,   account_number text,   transaction_reference text,   receipt_file_id text,   receipt_file_path text,   verification_status text NOT NULL DEFAULT 'pending'::text,   verified_by uuid,   verified_at timestamp with time zone,   rejection_reason text,   notes text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   created_by uuid,   updated_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_pkey PRIMARY KEY (id);

ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES users (id);

CREATE INDEX idx_po_payments_po_id ON public.purchase_order_payments USING btree (purchase_order_id);
CREATE INDEX idx_po_payments_payment_date ON public.purchase_order_payments USING btree (payment_date);
CREATE INDEX idx_po_payments_verification_status ON public.purchase_order_payments USING btree (verification_status);
CREATE INDEX idx_po_payments_created_at ON public.purchase_order_payments USING btree (created_at);



-- =====================================================
-- Table: purchase_orders
-- Generated: 2025-12-07 21:48:59
-- =====================================================

CREATE TABLE purchase_orders (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   po_number text NOT NULL,   rfq_id text,   project_id text,   supplier_id text NOT NULL,   order_date timestamp with time zone DEFAULT now(),   expected_delivery_date timestamp with time zone,   buyer_details jsonb,   supplier_name text NOT NULL,   supplier_address jsonb,   supplier_contact text,   subtotal numeric(15,2) DEFAULT 0,   tax_rate numeric(5,2) DEFAULT 0,   tax_amount numeric(15,2) DEFAULT 0,   grand_total numeric(15,2) DEFAULT 0,   status text DEFAULT 'Draft'::text,   notes text,   created_by uuid NOT NULL,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   purpose text DEFAULT 'finished_goods'::text,   currency text DEFAULT 'CNY'::text,   paid_amount numeric(15,2) DEFAULT 0,   payment_terms text,   payment_due_date date,   sales_order_id text ); 

ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_pkey PRIMARY KEY (id);

ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_po_number_key UNIQUE (po_number);

ALTER TABLE purchase_orders ADD CONSTRAINT fk_purchase_orders_sales_order FOREIGN KEY (sales_order_id) REFERENCES orders (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE UNIQUE INDEX purchase_orders_po_number_key ON public.purchase_orders USING btree (po_number);
CREATE INDEX idx_purchase_orders_created_by ON public.purchase_orders USING btree (created_by);
CREATE INDEX idx_purchase_orders_expected_delivery_date ON public.purchase_orders USING btree (expected_delivery_date);
CREATE INDEX idx_purchase_orders_order_date ON public.purchase_orders USING btree (order_date DESC);
CREATE INDEX idx_purchase_orders_po_number ON public.purchase_orders USING btree (po_number);
CREATE INDEX idx_purchase_orders_project_id ON public.purchase_orders USING btree (project_id);
CREATE INDEX idx_purchase_orders_status ON public.purchase_orders USING btree (status);
CREATE INDEX idx_purchase_orders_supplier_id ON public.purchase_orders USING btree (supplier_id);
CREATE INDEX idx_purchase_orders_rfq_id ON public.purchase_orders USING btree (rfq_id);
CREATE INDEX idx_purchase_orders_currency ON public.purchase_orders USING btree (currency);
CREATE INDEX idx_purchase_orders_sales_order_id ON public.purchase_orders USING btree (sales_order_id);



-- =====================================================
-- Table: quotation_ai_insights
-- Generated: 2025-12-07 21:49:00
-- =====================================================

CREATE TABLE quotation_ai_insights (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_id text NOT NULL,   recommended_products jsonb DEFAULT '[]'::jsonb,   pricing_suggestions jsonb DEFAULT '[]'::jsonb,   profit_analysis jsonb DEFAULT '{}'::jsonb,   competitive_analysis jsonb DEFAULT '{}'::jsonb,   generated_content jsonb DEFAULT '{}'::jsonb,   scenarios jsonb DEFAULT '[]'::jsonb,   ai_model_used text,   confidence_score numeric(5,2),   analysis_version text DEFAULT '1.0'::text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_ai_insights ADD CONSTRAINT quotation_ai_insights_pkey PRIMARY KEY (id);

ALTER TABLE quotation_ai_insights ADD CONSTRAINT quotation_ai_insights_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

CREATE INDEX idx_quotation_ai_insights_quotation_id ON public.quotation_ai_insights USING btree (quotation_id);



-- =====================================================
-- Table: quotation_cost_allocations
-- Generated: 2025-12-07 21:49:00
-- =====================================================

CREATE TABLE quotation_cost_allocations (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_id text,   quotation_draft_id text,   quotation_item_id text,   product_id text,   product_name text NOT NULL,   quantity integer NOT NULL,   product_cost numeric(15,2) NOT NULL,   domestic_transport_allocated numeric(15,2) DEFAULT 0,   customs_clearance_allocated numeric(15,2) DEFAULT 0,   port_charges_allocated numeric(15,2) DEFAULT 0,   inspection_allocated numeric(15,2) DEFAULT 0,   international_freight_allocated numeric(15,2) DEFAULT 0,   insurance_allocated numeric(15,2) DEFAULT 0,   import_duty_allocated numeric(15,2) DEFAULT 0,   destination_clearance_allocated numeric(15,2) DEFAULT 0,   destination_transport_allocated numeric(15,2) DEFAULT 0,   allocation_method text,   allocation_ratio numeric(10,6),   total_cost_per_unit numeric(15,2),   selling_price_per_unit numeric(15,2),   profit_margin numeric(5,2),   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_pkey PRIMARY KEY (id);

ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_draft_id_fkey FOREIGN KEY (quotation_draft_id) REFERENCES quotation_drafts (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_item_id_fkey FOREIGN KEY (quotation_item_id) REFERENCES quotation_items (id);

CREATE INDEX idx_quotation_cost_allocations_draft_id ON public.quotation_cost_allocations USING btree (quotation_draft_id);
CREATE INDEX idx_quotation_cost_allocations_item_id ON public.quotation_cost_allocations USING btree (quotation_item_id);
CREATE INDEX idx_quotation_cost_allocations_quotation_id ON public.quotation_cost_allocations USING btree (quotation_id);



-- =====================================================
-- Table: quotation_drafts
-- Generated: 2025-12-07 21:49:00
-- =====================================================

CREATE TABLE quotation_drafts (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   project_id text NOT NULL,   customer_id text NOT NULL,   created_by uuid NOT NULL,   draft_data jsonb NOT NULL DEFAULT '{}'::jsonb,   incoterm text DEFAULT 'FOB'::text,   origin_port text,   destination_port text,   cost_allocation jsonb DEFAULT '{}'::jsonb,   pending_inquiries ARRAY DEFAULT '{}'::text[],   service_costs jsonb DEFAULT '{}'::jsonb,   status text DEFAULT 'editing'::text,   converted_to_quotation_id text,   converted_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   last_accessed_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_pkey PRIMARY KEY (id);

ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_converted_to_quotation_id_fkey FOREIGN KEY (converted_to_quotation_id) REFERENCES quotations (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

CREATE INDEX idx_quotation_drafts_created_by ON public.quotation_drafts USING btree (created_by);
CREATE INDEX idx_quotation_drafts_customer_id ON public.quotation_drafts USING btree (customer_id);
CREATE INDEX idx_quotation_drafts_last_accessed ON public.quotation_drafts USING btree (last_accessed_at DESC);
CREATE INDEX idx_quotation_drafts_project_id ON public.quotation_drafts USING btree (project_id);
CREATE INDEX idx_quotation_drafts_status ON public.quotation_drafts USING btree (status);



-- =====================================================
-- Table: quotation_items
-- Generated: 2025-12-07 21:49:01
-- =====================================================

CREATE TABLE quotation_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_id text NOT NULL,   product_id text,   product_name text NOT NULL,   product_name_cn text,   description text,   specs jsonb,   quantity integer NOT NULL,   unit text DEFAULT 'pcs'::text,   unit_price numeric(15,2) NOT NULL,   total_price numeric(15,2) NOT NULL,   notes text,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   ai_recommended boolean DEFAULT false,   ai_confidence numeric(5,2),   ai_reasoning text,   cost_info jsonb DEFAULT '{}'::jsonb,   profit_margin numeric(5,2),   price_strategy text,   sku text,   part_number text ); 

ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_pkey PRIMARY KEY (id);

ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

CREATE INDEX idx_quotation_items_ai_recommended ON public.quotation_items USING btree (ai_recommended) WHERE (ai_recommended = true);
CREATE INDEX idx_quotation_items_price_strategy ON public.quotation_items USING btree (price_strategy);
CREATE INDEX idx_quotation_items_product_id ON public.quotation_items USING btree (product_id);
CREATE INDEX idx_quotation_items_quotation_id ON public.quotation_items USING btree (quotation_id);
CREATE INDEX idx_quotation_items_sort_order ON public.quotation_items USING btree (quotation_id, sort_order);
CREATE INDEX idx_quotation_items_sku ON public.quotation_items USING btree (sku);
CREATE INDEX idx_quotation_items_part_number ON public.quotation_items USING btree (part_number);



-- =====================================================
-- Table: quotation_pricing_history
-- Generated: 2025-12-07 21:49:01
-- =====================================================

CREATE TABLE quotation_pricing_history (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   product_id text,   product_name text NOT NULL,   product_sku text,   customer_id text,   customer_name text NOT NULL,   quotation_id text,   unit_price numeric(15,2) NOT NULL,   quantity integer,   currency text DEFAULT 'USD'::text,   cost_at_time numeric(15,2),   effective_cost numeric(15,2),   profit_margin numeric(5,2),   quotation_status text,   was_accepted boolean DEFAULT false,   negotiated_price numeric(15,2),   final_order_value numeric(15,2),   quoted_at timestamp with time zone DEFAULT now(),   decision_date timestamp with time zone,   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_pkey PRIMARY KEY (id);

ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

CREATE INDEX idx_quotation_pricing_history_customer_id ON public.quotation_pricing_history USING btree (customer_id);
CREATE INDEX idx_quotation_pricing_history_product_id ON public.quotation_pricing_history USING btree (product_id);
CREATE INDEX idx_quotation_pricing_history_quotation_id ON public.quotation_pricing_history USING btree (quotation_id);
CREATE INDEX idx_quotation_pricing_history_quoted_at ON public.quotation_pricing_history USING btree (quoted_at DESC);
CREATE INDEX idx_quotation_pricing_history_was_accepted ON public.quotation_pricing_history USING btree (was_accepted);



-- =====================================================
-- Table: quotation_service_inquiries
-- Generated: 2025-12-07 21:49:02
-- =====================================================

CREATE TABLE quotation_service_inquiries (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_draft_id text NOT NULL,   service_type text NOT NULL,   provider_id text,   provider_name text,   provider_contact text,   inquiry_details jsonb NOT NULL,   status text DEFAULT 'pending'::text,   quoted_amount numeric(15,2),   quoted_currency text DEFAULT 'USD'::text,   quote_details jsonb,   quote_valid_until timestamp with time zone,   quote_received_at timestamp with time zone,   notes text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_service_inquiries ADD CONSTRAINT quotation_service_inquiries_pkey PRIMARY KEY (id);

ALTER TABLE quotation_service_inquiries ADD CONSTRAINT quotation_service_inquiries_quotation_draft_id_fkey FOREIGN KEY (quotation_draft_id) REFERENCES quotation_drafts (id);

CREATE INDEX idx_quotation_service_inquiries_draft_id ON public.quotation_service_inquiries USING btree (quotation_draft_id);
CREATE INDEX idx_quotation_service_inquiries_provider ON public.quotation_service_inquiries USING btree (provider_id);
CREATE INDEX idx_quotation_service_inquiries_status ON public.quotation_service_inquiries USING btree (status);
CREATE INDEX idx_quotation_service_inquiries_type ON public.quotation_service_inquiries USING btree (service_type);



-- =====================================================
-- Table: quotations
-- Generated: 2025-12-07 21:49:02
-- =====================================================

CREATE TABLE quotations (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_number text NOT NULL,   project_id text,   customer_id text NOT NULL,   customer_name text NOT NULL,   version integer DEFAULT 1,   status text DEFAULT 'Draft'::text,   currency text DEFAULT 'CNY'::text,   exchange_rate numeric(10,4) DEFAULT 1.0,   incoterm text DEFAULT 'FOB'::text,   port_of_loading text,   port_of_destination text,   shipping_method text,   payment_term text DEFAULT 'T/T'::text,   validity_days integer DEFAULT 30,   delivery_days integer DEFAULT 30,   total_amount numeric(15,2) DEFAULT 0,   discount numeric(15,2) DEFAULT 0,   final_amount numeric(15,2) DEFAULT 0,   notes text,   terms_and_conditions text,   prepared_by uuid NOT NULL,   approved_by uuid,   approved_at timestamp with time zone,   sent_at timestamp with time zone,   expired_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   cost_breakdown jsonb DEFAULT '{}'::jsonb,   total_weight numeric(15,3),   total_volume numeric(15,3),   pdf_file_path text ); 

ALTER TABLE quotations ADD CONSTRAINT quotations_pkey PRIMARY KEY (id);

ALTER TABLE quotations ADD CONSTRAINT quotations_quotation_number_key UNIQUE (quotation_number);

ALTER TABLE quotations ADD CONSTRAINT quotations_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES users (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_prepared_by_fkey FOREIGN KEY (prepared_by) REFERENCES users (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

CREATE UNIQUE INDEX quotations_quotation_number_key ON public.quotations USING btree (quotation_number);
CREATE INDEX idx_quotations_customer_id ON public.quotations USING btree (customer_id);
CREATE INDEX idx_quotations_expired_at ON public.quotations USING btree (expired_at);
CREATE INDEX idx_quotations_prepared_by ON public.quotations USING btree (prepared_by);
CREATE INDEX idx_quotations_project_id ON public.quotations USING btree (project_id);
CREATE INDEX idx_quotations_sent_at ON public.quotations USING btree (sent_at DESC);
CREATE INDEX idx_quotations_status ON public.quotations USING btree (status);
CREATE INDEX idx_quotations_version ON public.quotations USING btree (quotation_number, version);
CREATE INDEX idx_quotations_pdf_file_path ON public.quotations USING btree (pdf_file_path) WHERE (pdf_file_path IS NOT NULL);



-- =====================================================
-- Table: rfq_items
-- Generated: 2025-12-07 21:49:03
-- =====================================================

CREATE TABLE rfq_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   rfq_id text NOT NULL,   product_id text,   product_name text NOT NULL,   product_name_cn text,   description text,   sku text,   part_number text,   quantity integer NOT NULL,   unit text DEFAULT 'PCS'::text,   target_price numeric(15,2),   currency text DEFAULT 'CNY'::text,   required_specs jsonb,   sort_order integer DEFAULT 0,   remarks text,   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_pkey PRIMARY KEY (id);

ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);

CREATE INDEX idx_rfq_items_product_id ON public.rfq_items USING btree (product_id);
CREATE INDEX idx_rfq_items_rfq_id ON public.rfq_items USING btree (rfq_id);
CREATE INDEX idx_rfq_items_sort_order ON public.rfq_items USING btree (rfq_id, sort_order);



-- =====================================================
-- Table: rfq_product_selections
-- Generated: 2025-12-07 21:49:03
-- =====================================================

CREATE TABLE rfq_product_selections (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   rfq_id text NOT NULL,   product_id text,   selected_quotation_id text NOT NULL,   selected_quotation_item_id text NOT NULL,   selected_supplier_id text NOT NULL,   unit_price numeric(15,2) NOT NULL,   currency text DEFAULT 'USD'::text,   selection_reason text,   selection_notes text,   selected_by uuid NOT NULL,   selected_at timestamp with time zone DEFAULT now(),   rfq_item_id text ); 

ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_pkey PRIMARY KEY (id);

ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_rfq_item_id_fkey FOREIGN KEY (rfq_item_id) REFERENCES rfq_items (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_by_fkey FOREIGN KEY (selected_by) REFERENCES users (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_quotation_id_fkey FOREIGN KEY (selected_quotation_id) REFERENCES rfq_quotations (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_quotation_item_id_fkey FOREIGN KEY (selected_quotation_item_id) REFERENCES rfq_quotation_items (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_supplier_id_fkey FOREIGN KEY (selected_supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_rfq_product_selections_product ON public.rfq_product_selections USING btree (product_id);
CREATE INDEX idx_rfq_product_selections_rfq ON public.rfq_product_selections USING btree (rfq_id);
CREATE INDEX idx_rfq_product_selections_rfq_item ON public.rfq_product_selections USING btree (rfq_item_id);
CREATE INDEX idx_rfq_product_selections_supplier ON public.rfq_product_selections USING btree (selected_supplier_id);
CREATE UNIQUE INDEX idx_rfq_selections_unique ON public.rfq_product_selections USING btree (rfq_id, COALESCE(rfq_item_id, product_id));



-- =====================================================
-- Table: rfq_quotation_items
-- Generated: 2025-12-07 21:49:04
-- =====================================================

CREATE TABLE rfq_quotation_items (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_id text NOT NULL,   product_id text,   product_name text NOT NULL,   product_description text,   specifications text,   quantity integer NOT NULL,   unit text DEFAULT 'pcs'::text,   unit_price numeric(15,2) NOT NULL,   total_price numeric(15,2) NOT NULL,   moq integer,   lead_time_days integer,   origin_country text,   is_selected boolean DEFAULT false,   selection_reason text,   notes text,   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_pkey PRIMARY KEY (id);

ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_rfq_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES rfq_quotations (id);

CREATE INDEX idx_rfq_quotation_items_product_id ON public.rfq_quotation_items USING btree (product_id);
CREATE INDEX idx_rfq_quotation_items_quotation_id ON public.rfq_quotation_items USING btree (quotation_id);
CREATE INDEX idx_rfq_quotation_items_selected ON public.rfq_quotation_items USING btree (is_selected) WHERE (is_selected = true);



-- =====================================================
-- Table: rfq_quotations
-- Generated: 2025-12-07 21:49:04
-- =====================================================

CREATE TABLE rfq_quotations (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   supplier_id text NOT NULL,   quotation_number text,   quoted_by text,   quoted_at timestamp with time zone DEFAULT now(),   currency text DEFAULT 'CNY'::text,   incoterm text,   payment_terms text,   delivery_terms text,   lead_time_days integer,   valid_from date DEFAULT CURRENT_DATE,   valid_until date,   total_amount numeric(15,2),   status text DEFAULT 'received'::text,   quality_score numeric(3,2),   price_score numeric(3,2),   delivery_score numeric(3,2),   overall_score numeric(3,2),   notes text,   ai_analysis jsonb,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   rfq_id text NOT NULL ); 

ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_pkey PRIMARY KEY (id);

ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_rfq_new_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_rfq_quotations_quoted_at ON public.rfq_quotations USING btree (quoted_at DESC);
CREATE INDEX idx_rfq_quotations_rfq_id ON public.rfq_quotations USING btree (rfq_id);
CREATE INDEX idx_rfq_quotations_status ON public.rfq_quotations USING btree (status);
CREATE INDEX idx_rfq_quotations_supplier_id ON public.rfq_quotations USING btree (supplier_id);



-- =====================================================
-- Table: rfq_suppliers
-- Generated: 2025-12-07 21:49:05
-- =====================================================

CREATE TABLE rfq_suppliers (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   rfq_id text NOT NULL,   supplier_id text NOT NULL,   sent_at timestamp with time zone,   sent_to_email text,   send_status text DEFAULT 'pending'::text,   replied_at timestamp with time zone,   reply_status text DEFAULT 'pending'::text,   notes text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_pkey PRIMARY KEY (id);

ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_rfq_id_supplier_id_key UNIQUE (rfq_id, supplier_id);

ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE UNIQUE INDEX rfq_suppliers_rfq_id_supplier_id_key ON public.rfq_suppliers USING btree (rfq_id, supplier_id);
CREATE INDEX idx_rfq_suppliers_reply_status ON public.rfq_suppliers USING btree (reply_status);
CREATE INDEX idx_rfq_suppliers_rfq_id ON public.rfq_suppliers USING btree (rfq_id);
CREATE INDEX idx_rfq_suppliers_send_status ON public.rfq_suppliers USING btree (send_status);
CREATE INDEX idx_rfq_suppliers_sent_at ON public.rfq_suppliers USING btree (sent_at DESC);
CREATE INDEX idx_rfq_suppliers_supplier_id ON public.rfq_suppliers USING btree (supplier_id);



-- =====================================================
-- Table: rfqs
-- Generated: 2025-12-07 21:49:05
-- =====================================================

CREATE TABLE rfqs (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   rfq_number text NOT NULL,   title text NOT NULL,   description text,   project_id text,   customer_id text,   currency text DEFAULT 'CNY'::text,   incoterm text,   payment_terms text,   expected_delivery_date date,   status text DEFAULT 'draft'::text,   ai_analysis jsonb,   ai_analyzed_at timestamp with time zone,   agent_config jsonb,   created_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   attachments ARRAY DEFAULT '{}'::text[],   issue_date date,   response_deadline date,   required_by_date date,   special_instructions text,   port_of_loading text,   port_of_destination text,   sent_at timestamp with time zone ); 

ALTER TABLE rfqs ADD CONSTRAINT rfqs_pkey PRIMARY KEY (id);

ALTER TABLE rfqs ADD CONSTRAINT rfqs_rfq_number_key UNIQUE (rfq_number);

ALTER TABLE rfqs ADD CONSTRAINT rfqs_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE rfqs ADD CONSTRAINT rfqs_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE rfqs ADD CONSTRAINT rfqs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

CREATE UNIQUE INDEX rfqs_rfq_number_key ON public.rfqs USING btree (rfq_number);
CREATE INDEX idx_rfqs_created_at ON public.rfqs USING btree (created_at DESC);
CREATE INDEX idx_rfqs_customer_id ON public.rfqs USING btree (customer_id);
CREATE INDEX idx_rfqs_project_id ON public.rfqs USING btree (project_id);
CREATE INDEX idx_rfqs_rfq_number ON public.rfqs USING btree (rfq_number);
CREATE INDEX idx_rfqs_status ON public.rfqs USING btree (status);



-- =====================================================
-- Table: service_inquiry_records
-- Generated: 2025-12-07 21:49:06
-- =====================================================

CREATE TABLE service_inquiry_records (   id uuid NOT NULL DEFAULT gen_random_uuid(),   inquiry_number varchar(50) NOT NULL,   project_id uuid,   cost_budget_id uuid,   cost_item_id uuid,   service_category varchar(50) NOT NULL,   provider_type varchar(50) NOT NULL,   provider_id uuid NOT NULL,   provider_name varchar(200),   contact_person varchar(100),   inquiry_type varchar(100) NOT NULL,   inquiry_details jsonb NOT NULL,   contact_method varchar(50),   recipient_email varchar(200),   recipient_phone varchar(50),   recipient_wechat varchar(100),   email_subject varchar(500),   email_body text,   status varchar(50) DEFAULT 'DRAFT'::character varying,   sent_at timestamp with time zone,   response_at timestamp with time zone,   follow_up_at timestamp with time zone,   quoted_amount numeric(15,2),   quoted_currency varchar(10) DEFAULT 'CNY'::character varying,   quoted_amount_cny numeric(15,2),   exchange_rate numeric(10,4),   validity_period integer,   payment_terms text,   lead_time integer,   special_terms text,   is_best_offer boolean DEFAULT false,   comparison_notes text,   notes text,   attachments ARRAY DEFAULT '{}'::text[],   internal_notes text,   metadata jsonb,   created_by uuid,   updated_by uuid,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE service_inquiry_records ADD CONSTRAINT service_inquiry_records_pkey PRIMARY KEY (id);

ALTER TABLE service_inquiry_records ADD CONSTRAINT service_inquiry_records_inquiry_number_key UNIQUE (inquiry_number);

CREATE UNIQUE INDEX service_inquiry_records_inquiry_number_key ON public.service_inquiry_records USING btree (inquiry_number);
CREATE INDEX idx_service_inquiry_category ON public.service_inquiry_records USING btree (service_category);
CREATE INDEX idx_service_inquiry_cost_budget ON public.service_inquiry_records USING btree (cost_budget_id);
CREATE INDEX idx_service_inquiry_cost_item ON public.service_inquiry_records USING btree (cost_item_id);
CREATE INDEX idx_service_inquiry_number ON public.service_inquiry_records USING btree (inquiry_number);
CREATE INDEX idx_service_inquiry_project ON public.service_inquiry_records USING btree (project_id);
CREATE INDEX idx_service_inquiry_provider ON public.service_inquiry_records USING btree (provider_type, provider_id);
CREATE INDEX idx_service_inquiry_sent_at ON public.service_inquiry_records USING btree (sent_at DESC);
CREATE INDEX idx_service_inquiry_status ON public.service_inquiry_records USING btree (status);



-- =====================================================
-- Table: shipments
-- Generated: 2025-12-07 21:49:06
-- =====================================================

CREATE TABLE shipments (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_id text NOT NULL,   shipment_number text NOT NULL,   batch_number integer NOT NULL,   items jsonb NOT NULL,   shipment_date date,   estimated_delivery_date date,   actual_delivery_date date,   transport_mode text,   carrier text,   vessel_name text,   voyage_number text,   container_number text,   container_type text,   seal_number text,   flight_number text,   awb_number text,   port_of_loading text,   port_of_discharge text,   bl_number text,   bl_type text,   bl_date date,   freight_forwarder text,   booking_number text,   etd date,   atd date,   eta date,   ata date,   status text NOT NULL DEFAULT 'preparing'::text,   tracking_url text,   loading_photos jsonb,   notes text,   created_by text,   created_at timestamp with time zone NOT NULL DEFAULT now(),   updated_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE shipments ADD CONSTRAINT shipments_pkey PRIMARY KEY (id);

ALTER TABLE shipments ADD CONSTRAINT shipments_shipment_number_key UNIQUE (shipment_number);

ALTER TABLE shipments ADD CONSTRAINT shipments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

CREATE UNIQUE INDEX shipments_shipment_number_key ON public.shipments USING btree (shipment_number);
CREATE INDEX idx_shipments_order_id ON public.shipments USING btree (order_id);
CREATE INDEX idx_shipments_shipment_number ON public.shipments USING btree (shipment_number);
CREATE INDEX idx_shipments_status ON public.shipments USING btree (status);
CREATE INDEX idx_shipments_shipment_date ON public.shipments USING btree (shipment_date);
CREATE UNIQUE INDEX idx_shipments_order_batch ON public.shipments USING btree (order_id, batch_number);



-- =====================================================
-- Table: shipping_lines
-- Generated: 2025-12-07 21:49:06
-- =====================================================

CREATE TABLE shipping_lines (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   code text NOT NULL,   name text NOT NULL,   name_cn text NOT NULL,   type text NOT NULL,   website text,   contact text,   description text,   is_active boolean DEFAULT true,   sort_order integer DEFAULT 0,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE shipping_lines ADD CONSTRAINT shipping_lines_pkey PRIMARY KEY (id);

ALTER TABLE shipping_lines ADD CONSTRAINT shipping_lines_code_key UNIQUE (code);

CREATE UNIQUE INDEX shipping_lines_code_key ON public.shipping_lines USING btree (code);



-- =====================================================
-- Table: supplier_bank_accounts
-- Generated: 2025-12-07 21:49:07
-- =====================================================

CREATE TABLE supplier_bank_accounts (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   supplier_id text NOT NULL,   bank_name text NOT NULL,   account_number text NOT NULL,   account_holder_name text,   swift_code text,   iban text,   currency text DEFAULT 'USD'::text,   is_primary boolean DEFAULT false,   notes text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE supplier_bank_accounts ADD CONSTRAINT supplier_bank_accounts_pkey PRIMARY KEY (id);

ALTER TABLE supplier_bank_accounts ADD CONSTRAINT supplier_bank_accounts_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_supplier_bank_accounts_is_primary ON public.supplier_bank_accounts USING btree (supplier_id, is_primary) WHERE (is_primary = true);
CREATE INDEX idx_supplier_bank_accounts_supplier_id ON public.supplier_bank_accounts USING btree (supplier_id);



-- =====================================================
-- Table: supplier_contacts
-- Generated: 2025-12-07 21:49:07
-- =====================================================

CREATE TABLE supplier_contacts (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   supplier_id text NOT NULL,   name text NOT NULL,   position text,   department text,   email text NOT NULL,   phone text,   mobile text,   wechat text,   whatsapp text,   is_primary boolean DEFAULT false,   notes text,   avatar_url text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE supplier_contacts ADD CONSTRAINT supplier_contacts_pkey PRIMARY KEY (id);

ALTER TABLE supplier_contacts ADD CONSTRAINT supplier_contacts_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_supplier_contacts_email ON public.supplier_contacts USING btree (email);
CREATE INDEX idx_supplier_contacts_is_primary ON public.supplier_contacts USING btree (supplier_id, is_primary);
CREATE INDEX idx_supplier_contacts_supplier_id ON public.supplier_contacts USING btree (supplier_id);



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



-- =====================================================
-- Table: templates
-- Generated: 2025-12-07 21:49:08
-- =====================================================

CREATE TABLE templates (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   name text NOT NULL,   description text,   category text,   status text DEFAULT 'Active'::text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE templates ADD CONSTRAINT templates_pkey PRIMARY KEY (id);




-- =====================================================
-- Table: user_settings
-- Generated: 2025-12-07 21:49:09
-- =====================================================

CREATE TABLE user_settings (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   user_id uuid NOT NULL,   smtp_host text,   smtp_port integer,   smtp_user text,   smtp_pass text,   smtp_from text,   smtp_secure boolean DEFAULT false,   rfq_email_company_name text,   rfq_email_subject text,   rfq_email_greeting text,   rfq_email_intro text,   rfq_email_closing text,   rfq_email_signature text,   rfq_email_footer text,   language text DEFAULT 'zh'::text,   timezone text DEFAULT 'Asia/Shanghai'::text,   currency text DEFAULT 'CNY'::text,   theme text DEFAULT 'light'::text,   email_notifications boolean DEFAULT true,   push_notifications boolean DEFAULT true,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   inquiry_email_company_name text,   inquiry_email_greeting text,   inquiry_email_closing text,   inquiry_email_signature text,   inquiry_email_footer text,   quotation_email_subject text,   quotation_email_greeting text,   quotation_email_intro text,   quotation_email_payment_terms text,   quotation_email_validity text,   quotation_email_closing text,   quotation_email_signature text,   quotation_email_footer text,   order_email_subject text,   order_email_greeting text,   order_email_confirmation text,   order_email_delivery_note text,   order_email_notes text,   order_email_signature text,   shipment_email_subject text,   shipment_email_greeting text,   shipment_email_tracking_info text,   shipment_email_signature text,   payment_email_subject text,   payment_email_greeting text,   payment_email_reminder text,   payment_email_bank_info text,   payment_email_signature text ); 

ALTER TABLE user_settings ADD CONSTRAINT user_settings_pkey PRIMARY KEY (id);

ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_key UNIQUE (user_id);

ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id);

CREATE UNIQUE INDEX user_settings_user_id_key ON public.user_settings USING btree (user_id);




