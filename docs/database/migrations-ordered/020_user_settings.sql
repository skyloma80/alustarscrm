-- =====================================================
-- Migration: 020
-- Table: user_settings
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE user_settings (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  user_id UUID NOT NULL,
  smtp_host TEXT,
  smtp_port INTEGER,
  smtp_user TEXT,
  smtp_pass TEXT,
  smtp_from TEXT,
  smtp_secure BOOLEAN DEFAULT false,
  rfq_email_company_name TEXT,
  rfq_email_subject TEXT,
  rfq_email_greeting TEXT,
  rfq_email_intro TEXT,
  rfq_email_closing TEXT,
  rfq_email_signature TEXT,
  rfq_email_footer TEXT,
  language TEXT DEFAULT 'zh'::text,
  timezone TEXT DEFAULT 'Asia/Shanghai'::text,
  currency TEXT DEFAULT 'CNY'::text,
  theme TEXT DEFAULT 'light'::text,
  email_notifications BOOLEAN DEFAULT true,
  push_notifications BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  inquiry_email_company_name TEXT,
  inquiry_email_greeting TEXT,
  inquiry_email_closing TEXT,
  inquiry_email_signature TEXT,
  inquiry_email_footer TEXT,
  quotation_email_subject TEXT,
  quotation_email_greeting TEXT,
  quotation_email_intro TEXT,
  quotation_email_payment_terms TEXT,
  quotation_email_validity TEXT,
  quotation_email_closing TEXT,
  quotation_email_signature TEXT,
  quotation_email_footer TEXT,
  order_email_subject TEXT,
  order_email_greeting TEXT,
  order_email_confirmation TEXT,
  order_email_delivery_note TEXT,
  order_email_notes TEXT,
  order_email_signature TEXT,
  shipment_email_subject TEXT,
  shipment_email_greeting TEXT,
  shipment_email_tracking_info TEXT,
  shipment_email_signature TEXT,
  payment_email_subject TEXT,
  payment_email_greeting TEXT,
  payment_email_reminder TEXT,
  payment_email_bank_info TEXT,
  payment_email_signature TEXT
);

-- Primary Key
ALTER TABLE user_settings ADD CONSTRAINT user_settings_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_key UNIQUE (user_id);

-- Foreign Keys
ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX user_settings_user_id_key ON public.user_settings USING btree (user_id);
