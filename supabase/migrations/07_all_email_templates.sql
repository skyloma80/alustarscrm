-- 添加所有邮件模板字段到 user_settings 表

-- 报价邮件模板（Quotation Email Template）
ALTER TABLE IF EXISTS "public"."user_settings"
ADD COLUMN IF NOT EXISTS "quotation_email_subject" text,
ADD COLUMN IF NOT EXISTS "quotation_email_greeting" text,
ADD COLUMN IF NOT EXISTS "quotation_email_intro" text,
ADD COLUMN IF NOT EXISTS "quotation_email_payment_terms" text,
ADD COLUMN IF NOT EXISTS "quotation_email_validity" text,
ADD COLUMN IF NOT EXISTS "quotation_email_closing" text,
ADD COLUMN IF NOT EXISTS "quotation_email_signature" text,
ADD COLUMN IF NOT EXISTS "quotation_email_footer" text;

-- 订单确认邮件模板（Order Confirmation Email Template）
ALTER TABLE IF EXISTS "public"."user_settings"
ADD COLUMN IF NOT EXISTS "order_email_subject" text,
ADD COLUMN IF NOT EXISTS "order_email_greeting" text,
ADD COLUMN IF NOT EXISTS "order_email_confirmation" text,
ADD COLUMN IF NOT EXISTS "order_email_delivery_note" text,
ADD COLUMN IF NOT EXISTS "order_email_notes" text,
ADD COLUMN IF NOT EXISTS "order_email_signature" text;

-- 发货通知邮件模板（Shipment Email Template）
ALTER TABLE IF EXISTS "public"."user_settings"
ADD COLUMN IF NOT EXISTS "shipment_email_subject" text,
ADD COLUMN IF NOT EXISTS "shipment_email_greeting" text,
ADD COLUMN IF NOT EXISTS "shipment_email_tracking_info" text,
ADD COLUMN IF NOT EXISTS "shipment_email_signature" text;

-- 付款提醒邮件模板（Payment Reminder Email Template）
ALTER TABLE IF EXISTS "public"."user_settings"
ADD COLUMN IF NOT EXISTS "payment_email_subject" text,
ADD COLUMN IF NOT EXISTS "payment_email_greeting" text,
ADD COLUMN IF NOT EXISTS "payment_email_reminder" text,
ADD COLUMN IF NOT EXISTS "payment_email_bank_info" text,
ADD COLUMN IF NOT EXISTS "payment_email_signature" text;

-- 添加注释
COMMENT ON COLUMN "public"."user_settings"."quotation_email_subject" IS '报价邮件-主题模板';
COMMENT ON COLUMN "public"."user_settings"."quotation_email_greeting" IS '报价邮件-问候语';
COMMENT ON COLUMN "public"."user_settings"."quotation_email_intro" IS '报价邮件-开场白';
COMMENT ON COLUMN "public"."user_settings"."quotation_email_payment_terms" IS '报价邮件-付款条款';
COMMENT ON COLUMN "public"."user_settings"."quotation_email_validity" IS '报价邮件-有效期说明';
COMMENT ON COLUMN "public"."user_settings"."quotation_email_closing" IS '报价邮件-结束语';
COMMENT ON COLUMN "public"."user_settings"."quotation_email_signature" IS '报价邮件-签名';
COMMENT ON COLUMN "public"."user_settings"."quotation_email_footer" IS '报价邮件-页脚';

COMMENT ON COLUMN "public"."user_settings"."order_email_subject" IS '订单邮件-主题';
COMMENT ON COLUMN "public"."user_settings"."order_email_greeting" IS '订单邮件-问候语';
COMMENT ON COLUMN "public"."user_settings"."order_email_confirmation" IS '订单邮件-确认信息';
COMMENT ON COLUMN "public"."user_settings"."order_email_delivery_note" IS '订单邮件-交期说明';
COMMENT ON COLUMN "public"."user_settings"."order_email_notes" IS '订单邮件-注意事项';
COMMENT ON COLUMN "public"."user_settings"."order_email_signature" IS '订单邮件-签名';

COMMENT ON COLUMN "public"."user_settings"."shipment_email_subject" IS '发货邮件-主题';
COMMENT ON COLUMN "public"."user_settings"."shipment_email_greeting" IS '发货邮件-问候语';
COMMENT ON COLUMN "public"."user_settings"."shipment_email_tracking_info" IS '发货邮件-物流信息';
COMMENT ON COLUMN "public"."user_settings"."shipment_email_signature" IS '发货邮件-签名';

COMMENT ON COLUMN "public"."user_settings"."payment_email_subject" IS '付款提醒邮件-主题';
COMMENT ON COLUMN "public"."user_settings"."payment_email_greeting" IS '付款提醒邮件-问候语';
COMMENT ON COLUMN "public"."user_settings"."payment_email_reminder" IS '付款提醒邮件-提醒内容';
COMMENT ON COLUMN "public"."user_settings"."payment_email_bank_info" IS '付款提醒邮件-银行信息';
COMMENT ON COLUMN "public"."user_settings"."payment_email_signature" IS '付款提醒邮件-签名';
