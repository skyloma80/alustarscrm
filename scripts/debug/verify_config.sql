-- 验证配置是否正确导入

\echo '==========================================';
\echo '🔍 检查配置导入状态';
\echo '==========================================';
\echo '';

-- 1. 检查用户设置
\echo '📧 1. 用户邮箱设置:';
SELECT 
  user_id,
  smtp_host,
  smtp_port,
  smtp_user,
  smtp_from,
  rfq_email_company_name
FROM public.user_settings
WHERE smtp_user = '271341794@qq.com';

\echo '';

-- 2. 检查 AI 配置
\echo '🤖 2. AI 服务配置:';
SELECT 
  config_key,
  config_value->'api_key' as api_key_preview,
  config_value->'default_model' as model,
  config_type,
  description
FROM public.app_config
WHERE config_key = 'ai_service_config';

\echo '';

-- 3. 检查邮件模板
\echo '📝 3. 邮件模板:';
SELECT 
  config_key,
  config_value->>'subject' as subject,
  config_value->>'companyName' as company,
  description
FROM public.app_config
WHERE config_key LIKE 'email_template%';

\echo '';

-- 4. 检查 AI Agent 提示词
\echo '🎯 4. AI Agent 配置:';
SELECT 
  config_key,
  LEFT(config_value->>'system_prompt', 50) || '...' as prompt_preview,
  description
FROM public.app_config
WHERE config_key LIKE '%prompt';

\echo '';
\echo '==========================================';
\echo '✅ 配置检查完成';
\echo '==========================================';
