-- Quick fix: Add SMTP config for all users
DO $$
DECLARE
  user_record RECORD;
  config_count INTEGER := 0;
BEGIN
  RAISE NOTICE 'Starting SMTP configuration...';
  
  FOR user_record IN SELECT id, email FROM auth.users
  LOOP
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
      'smtp.qq.com',
      465,
      true,
      '271341794@qq.com',
      'idbscmdwlmemcadf',
      '271341794@qq.com',
      'RFQ Invitation: {rfq_number}',
      'Alustars',
      'Dear Supplier,',
      'We invite you to quote for the following items:',
      'Please provide your best quote by the deadline. Contact us if you have questions.',
      'Best regards!',
      'Looking forward to your response!'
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
    RAISE NOTICE 'SMTP configured for: % (%)', user_record.email, user_record.id;
  END LOOP;

  RAISE NOTICE '';
  RAISE NOTICE '===========================================';
  RAISE NOTICE 'SMTP configuration complete!';
  RAISE NOTICE 'Total users configured: %', config_count;
  RAISE NOTICE '===========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'SMTP Server: smtp.qq.com:465';
  RAISE NOTICE 'SMTP User: 271341794@qq.com';
  RAISE NOTICE '';
  
END $$;

-- Verify configuration
SELECT 
  us.user_id,
  u.email as user_email,
  us.smtp_host,
  us.smtp_port,
  us.smtp_user,
  CASE WHEN us.smtp_pass IS NOT NULL THEN 'Configured' ELSE 'Not set' END as smtp_pass_status,
  us.smtp_from
FROM public.user_settings us
LEFT JOIN auth.users u ON u.id = us.user_id
ORDER BY u.email;
