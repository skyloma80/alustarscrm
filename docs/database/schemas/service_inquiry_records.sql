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

