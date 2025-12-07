-- =====================================================
-- Table: user_settings
-- Generated: 2025-12-07 21:49:09
-- =====================================================

CREATE TABLE user_settings (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   user_id uuid NOT NULL,   smtp_host text,   smtp_port integer,   smtp_user text,   smtp_pass text,   smtp_from text,   smtp_secure boolean DEFAULT false,   rfq_email_company_name text,   rfq_email_subject text,   rfq_email_greeting text,   rfq_email_intro text,   rfq_email_closing text,   rfq_email_signature text,   rfq_email_footer text,   language text DEFAULT 'zh'::text,   timezone text DEFAULT 'Asia/Shanghai'::text,   currency text DEFAULT 'CNY'::text,   theme text DEFAULT 'light'::text,   email_notifications boolean DEFAULT true,   push_notifications boolean DEFAULT true,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   inquiry_email_company_name text,   inquiry_email_greeting text,   inquiry_email_closing text,   inquiry_email_signature text,   inquiry_email_footer text,   quotation_email_subject text,   quotation_email_greeting text,   quotation_email_intro text,   quotation_email_payment_terms text,   quotation_email_validity text,   quotation_email_closing text,   quotation_email_signature text,   quotation_email_footer text,   order_email_subject text,   order_email_greeting text,   order_email_confirmation text,   order_email_delivery_note text,   order_email_notes text,   order_email_signature text,   shipment_email_subject text,   shipment_email_greeting text,   shipment_email_tracking_info text,   shipment_email_signature text,   payment_email_subject text,   payment_email_greeting text,   payment_email_reminder text,   payment_email_bank_info text,   payment_email_signature text ); 

ALTER TABLE user_settings ADD CONSTRAINT user_settings_pkey PRIMARY KEY (id);

ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_key UNIQUE (user_id);

ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id);

CREATE UNIQUE INDEX user_settings_user_id_key ON public.user_settings USING btree (user_id);

