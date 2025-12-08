-- =====================================================
-- Delete Unused Tables
-- Generated: 2025-12-07 22:54:38
-- =====================================================
-- [002] audit_logs - Audit logs not implemented
DROP TABLE IF EXISTS public.audit_logs CASCADE;
-- [016] service_inquiry_records - Service inquiry not implemented
DROP TABLE IF EXISTS public.service_inquiry_records CASCADE;
-- [019] templates - Template management not implemented
DROP TABLE IF EXISTS public.templates CASCADE;
-- [032] quotation_ai_insights - AI insights not implemented
DROP TABLE IF EXISTS public.quotation_ai_insights CASCADE;
-- [033] quotation_drafts - Use quotation status instead
DROP TABLE IF EXISTS public.quotation_drafts CASCADE;
-- [035] quotation_pricing_history - Pricing history not implemented
DROP TABLE IF EXISTS public.quotation_pricing_history CASCADE;
-- [044] quotation_service_inquiries - Service inquiries not implemented
DROP TABLE IF EXISTS public.quotation_service_inquiries CASCADE;

