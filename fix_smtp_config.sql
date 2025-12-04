-- ==========================================
-- 快速修复：为当前所有用户添加 SMTP 配置
-- 执行方式：在 Supabase Studio SQL Editor 中运行
-- ==========================================

DO $$
DECLARE
  user_record RECORD;
  config_count INTEGER := 0;
BEGIN
  RAISE NOTICE '开始配置 SMTP...';
  
  -- 遍历所有用户
  FOR user_record IN SELECT id, email FROM auth.users
  LOOP
    -- 为每个用户插入或更新 SMTP 配置
    INSERT INTO public.user_settings (
      user_id,
      smtp_host,
      smtp_port,
      smtp_secure,
      smtp_user,
      smtp_pass,
      smtp_from,
      rfq_email_subject,
      rfq_email_company_name,
      rfq_email_greeting,
      rfq_email_intro,
      rfq_email_closing,
      rfq_email_signature,
      rfq_email_footer
    ) VALUES (
      user_record.id,
      -- SMTP 配置 (QQ邮箱)
      'smtp.qq.com',                    -- SMTP服务器
      465,                              -- 端口
      true,                             -- 使用SSL/TLS
      '271341794@qq.com',               -- 发件人邮箱
      'idbscmdwlmemcadf',               -- SMTP授权码
      '271341794@qq.com',               -- 发件人地址
      
      -- 邮件模板配置
      '报价邀请函: {rfq_number}',
      'Alustars',
      '尊敬的供应商，您好！',
      '我们诚邀您为以下项目提供报价：',
      '请在截止日期前提供您的最优报价，如有疑问请随时联系我们。',
      '此致敬礼！',
      '期待您的及时回复！如有任何疑问，欢迎随时联系我们。'
    )
    ON CONFLICT (user_id) DO UPDATE SET
      smtp_host = EXCLUDED.smtp_host,
      smtp_port = EXCLUDED.smtp_port,
      smtp_secure = EXCLUDED.smtp_secure,
      smtp_user = EXCLUDED.smtp_user,
      smtp_pass = EXCLUDED.smtp_pass,
      smtp_from = EXCLUDED.smtp_from,
      rfq_email_subject = EXCLUDED.rfq_email_subject,
      rfq_email_company_name = EXCLUDED.rfq_email_company_name,
      rfq_email_greeting = EXCLUDED.rfq_email_greeting,
      rfq_email_intro = EXCLUDED.rfq_email_intro,
      rfq_email_closing = EXCLUDED.rfq_email_closing,
      rfq_email_signature = EXCLUDED.rfq_email_signature,
      rfq_email_footer = EXCLUDED.rfq_email_footer,
      updated_at = NOW();
    
    config_count := config_count + 1;
    RAISE NOTICE '✅ 已为用户配置 SMTP: % (%)', user_record.email, user_record.id;
  END LOOP;

  RAISE NOTICE '';
  RAISE NOTICE '===========================================';
  RAISE NOTICE '✅ SMTP 配置完成！';
  RAISE NOTICE '共为 % 个用户配置了邮箱设置', config_count;
  RAISE NOTICE '===========================================';
  RAISE NOTICE '';
  RAISE NOTICE '📧 SMTP 服务器: smtp.qq.com:465';
  RAISE NOTICE '📧 发件邮箱: 271341794@qq.com';
  RAISE NOTICE '';
  
END $$;

-- 验证配置
SELECT 
  us.user_id,
  u.email as user_email,
  us.smtp_host,
  us.smtp_port,
  us.smtp_user,
  CASE WHEN us.smtp_pass IS NOT NULL THEN '已配置' ELSE '未配置' END as smtp_pass_status,
  us.smtp_from
FROM public.user_settings us
LEFT JOIN auth.users u ON u.id = us.user_id
ORDER BY u.email;
