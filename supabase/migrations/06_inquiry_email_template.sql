-- 添加询价邮件模板字段到 user_settings 表

-- 添加询价邮件模板字段
ALTER TABLE IF EXISTS "public"."user_settings"
ADD COLUMN IF NOT EXISTS "inquiry_email_company_name" text,
ADD COLUMN IF NOT EXISTS "inquiry_email_greeting" text,
ADD COLUMN IF NOT EXISTS "inquiry_email_closing" text,
ADD COLUMN IF NOT EXISTS "inquiry_email_signature" text,
ADD COLUMN IF NOT EXISTS "inquiry_email_footer" text;

-- 添加注释
COMMENT ON COLUMN "public"."user_settings"."inquiry_email_company_name" IS '询价邮件-公司名称';
COMMENT ON COLUMN "public"."user_settings"."inquiry_email_greeting" IS '询价邮件-问候语';
COMMENT ON COLUMN "public"."user_settings"."inquiry_email_closing" IS '询价邮件-结束语';
COMMENT ON COLUMN "public"."user_settings"."inquiry_email_signature" IS '询价邮件-签名';
COMMENT ON COLUMN "public"."user_settings"."inquiry_email_footer" IS '询价邮件-页脚信息';
