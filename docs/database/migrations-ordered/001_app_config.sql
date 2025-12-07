-- =====================================================
-- Migration: 001
-- Table: app_config
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

CREATE TABLE app_config (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  config_key VARCHAR(100) NOT NULL,
  config_name VARCHAR(200) NOT NULL,
  config_description TEXT,
  config_value JSONB NOT NULL,
  config_type VARCHAR(50) NOT NULL,
  config_group VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  is_required BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_by UUID
);

-- Primary Key
ALTER TABLE app_config ADD CONSTRAINT app_config_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE app_config ADD CONSTRAINT app_config_config_key_key UNIQUE (config_key);

-- Foreign Keys
ALTER TABLE app_config ADD CONSTRAINT app_config_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX app_config_config_key_key ON public.app_config USING btree (config_key);
CREATE INDEX idx_app_config_key ON public.app_config USING btree (config_key);
CREATE INDEX idx_app_config_type ON public.app_config USING btree (config_type);
CREATE INDEX idx_app_config_active ON public.app_config USING btree (is_active);
