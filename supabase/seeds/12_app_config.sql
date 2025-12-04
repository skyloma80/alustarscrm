-- App Config 种子数据
-- 基于PI PDF中的公司信息和银行信息生成

-- 公司信息配置
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active, 
  created_at, 
  updated_at
) VALUES (
  'company_info',
  '公司信息',
  '公司基本信息配置',
  '{
    "company_name": "CHONGQING WEDO CO.,LTD",
    "company_name_cn": "重庆沃东商贸有限公司",
    "company_address": "#33-1-5-2, No.123,Tongxing North Road, Tongjiaxi Town, Beibei Distrct, Chongqing, China",
    "company_address_cn": "中国重庆市北碚区同兴镇同兴北路123号33-1-5-2",
    "company_city": "Chongqing",
    "company_city_cn": "重庆",
    "company_state": "Chongqing",
    "company_postal_code": "400020",
    "company_country": "China",
    "company_country_cn": "中国",
    "company_phone": "+86-23-63214167",
    "company_contact": "+86 159 2335 4664"
  }'::jsonb,
  'system',
  'company',
  true,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 银行信息配置
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active, 
  created_at, 
  updated_at
) VALUES (
  'bank_info',
  '银行信息',
  '公司收款银行账户信息',
  '{
    "beneficiary_name": "CHONGQING WEDO CO.,LTD",
    "account_number": "113070692357",
    "bank_name": "BANK OF CHINA JIANGBEI SUB-BRANCH CHONGQING",
    "bank_address": "18 JIANXIN NORTH ROAD, JIANGBEI DISTRICT 400020 CHONGQING CHINA",
    "swift_code": "BKCHCNBJ59A",
    "intermediary_bank_name": "BANK OF CHINA NEW YORK NY",
    "intermediary_swift_code": "BKCHUS33"
  }'::jsonb,
  'finance',
  'finance',
  true,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 应用基础信息配置
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active, 
  created_at, 
  updated_at
) VALUES (
  'app_basic_info',
  '应用基础信息',
  '应用名称、版本等基础信息',
  '{
    "app_name": "AluStars CRM",
    "app_version": "2.0.0",
    "default_currency": "USD",
    "default_language": "zh-CN",
    "session_timeout": 3600
  }'::jsonb,
  'system',
  'basic',
  true,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- AI 服务配置（如果不存在）
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active, 
  created_at, 
  updated_at
) VALUES (
  'ai_service_config',
  'AI 服务配置',
  'AI 服务提供商和模型配置',
  '{
    "provider": "deepseek",
    "api_key": "sk-021b3319148b4aee8ef542fb0d2402b8",
    "api_base_url": "https://api.deepseek.com/v1",
    "default_model": "deepseek-chat",
    "default_temperature": 0.3,
    "default_max_tokens": 8192
  }'::jsonb,
  'ai',
  'service',
  true,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO NOTHING;

-- 验证插入的数据
SELECT 
  config_key,
  config_name,
  config_description,
  config_type,
  config_group,
  is_active,
  created_at,
  updated_at
FROM app_config 
WHERE config_key IN ('company_info', 'bank_info', 'app_basic_info', 'ai_service_config')
ORDER BY config_key;
