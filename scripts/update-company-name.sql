-- =====================================================
-- 快速更新公司名称
-- 执行方式: npm run sql:run scripts/update-company-name.sql
-- =====================================================

-- 请修改下面的公司名称为你的实际公司名称
UPDATE app_config
SET 
  config_value = config_value || jsonb_build_object(
    'company_name', 'Your Company Name',        -- 👈 修改这里：英文公司名
    'company_name_cn', '您的公司名称'           -- 👈 修改这里：中文公司名
  ),
  updated_at = now()
WHERE config_key = 'company_info';

-- 验证更新结果
SELECT 
  config_key,
  config_value->>'company_name' as company_name,
  config_value->>'company_name_cn' as company_name_cn,
  updated_at
FROM app_config 
WHERE config_key = 'company_info';
