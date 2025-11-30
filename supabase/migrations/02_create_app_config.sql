-- =====================================================
-- 应用配置表
-- 用于存储系统级配置信息，如AI服务配置等
-- 参考 Zela CRM 设计
-- =====================================================

CREATE TABLE IF NOT EXISTS "public"."app_config" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 配置标识
    "config_key" varchar(100) UNIQUE NOT NULL,
    "config_name" varchar(200) NOT NULL,
    "config_description" text,
    
    -- 配置值
    "config_value" jsonb NOT NULL,
    
    -- 配置类型和分组
    "config_type" varchar(50) NOT NULL, -- 'ai', 'email', 'payment', 'system' etc.
    "config_group" varchar(50),
    
    -- 状态
    "is_active" boolean DEFAULT true,
    "is_required" boolean DEFAULT false,
    
    -- 审计字段
    "created_at" timestamptz DEFAULT now(),
    "updated_at" timestamptz DEFAULT now(),
    "updated_by" uuid REFERENCES auth.users(id)
);

ALTER TABLE "public"."app_config" OWNER TO "postgres";

-- 索引
CREATE INDEX IF NOT EXISTS "idx_app_config_key" ON "public"."app_config"("config_key");
CREATE INDEX IF NOT EXISTS "idx_app_config_type" ON "public"."app_config"("config_type");
CREATE INDEX IF NOT EXISTS "idx_app_config_active" ON "public"."app_config"("is_active");

-- 注释
COMMENT ON TABLE "public"."app_config" IS '应用配置表，存储系统级配置信息';
COMMENT ON COLUMN "public"."app_config"."config_key" IS '配置键，唯一标识符，如：ai_service_config';
COMMENT ON COLUMN "public"."app_config"."config_value" IS 'JSON格式的配置值';
COMMENT ON COLUMN "public"."app_config"."config_type" IS '配置类型：ai, email, payment, system等';

-- 触发器：自动更新 updated_at
CREATE OR REPLACE FUNCTION "public"."update_app_config_updated_at"()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trigger_app_config_updated_at"
    BEFORE UPDATE ON "public"."app_config"
    FOR EACH ROW
    EXECUTE FUNCTION "public"."update_app_config_updated_at"();

-- =====================================================
-- 初始化默认配置
-- =====================================================

-- AI 服务配置
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'ai_service_config',
    'AI服务配置',
    'AI解析服务的配置信息，包括API密钥、服务地址和模型设置',
    '{
        "api_key": "",
        "base_url": "https://api.deepseek.com/v1",
        "model": "deepseek-chat",
        "temperature": 0.3,
        "max_tokens": 64000,
        "timeout": 30000,
        "retry_attempts": 3
    }'::jsonb,
    'ai',
    'service',
    true,
    true
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 注意：业务相关的提示词配置（如RFQ比价）不在此配置，而是存储在业务表中
-- 例如：rfqs.agent_config 字段存储 RFQ 比价的提示词模板
-- 这样设计的优势：
-- 1. 不同业务可以有不同的提示词配置
-- 2. 配置更灵活，可以在业务层面调整
-- 3. 符合 Zela CRM 的设计理念：业务配置在业务表，系统配置在配置表

-- 系统设置
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'system_settings',
    '系统设置',
    '系统基础配置',
    '{
        "app_name": "AlustarsCRM",
        "app_version": "2.0.0",
        "default_currency": "USD",
        "default_language": "zh-CN",
        "session_timeout": 3600
    }'::jsonb,
    'system',
    'basic',
    true,
    true
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 邮件服务配置已移至用户个人设置（user_settings 表），不再使用 app_config

-- 公司信息配置（替代旧的 system_settings 表）
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'company_info',
    '公司信息',
    '公司基本信息配置',
    '{
        "company_name": "",
        "company_name_cn": "",
        "company_address": "",
        "company_address_cn": "",
        "company_city": "",
        "company_city_cn": "",
        "company_state": "",
        "company_postal_code": "",
        "company_country": "",
        "company_country_cn": "",
        "company_phone": "",
        "company_contact": ""
    }'::jsonb,
    'system',
    'company',
    true,
    false
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- =====================================================
-- 创建配置查询视图
-- =====================================================

CREATE OR REPLACE VIEW "public"."v_app_config_active" AS
SELECT 
    config_key,
    config_name,
    config_value,
    config_type,
    config_group,
    is_required,
    updated_at
FROM "public"."app_config" 
WHERE is_active = true
ORDER BY config_type, config_key;

COMMENT ON VIEW "public"."v_app_config_active" IS '活跃的应用配置视图';
