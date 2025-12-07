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

