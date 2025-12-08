-- =====================================================
-- Script: Delete Unused Tables
-- Generated: 2025-12-07 22:48:46
-- Purpose: Remove tables that are not used in the codebase
-- =====================================================
-- 
-- 鈿狅笍 WARNING: Review this script carefully before executing!
-- Some tables may be planned for future use.
--
-- Tables to delete: 6
-- 

-- =====================================================
-- SAFE TO DELETE (Not referenced anywhere)
-- =====================================================

-- [002] audit_logs - 审计日志功能未实现
DROP TABLE IF EXISTS public.audit_logs CASCADE;

-- [016] service_inquiry_records - 服务查询记录功能未实现
DROP TABLE IF EXISTS public.service_inquiry_records CASCADE;

-- [019] templates - 模板管理功能未实现
DROP TABLE IF EXISTS public.templates CASCADE;

-- [032] quotation_ai_insights - AI报价分析功能未实现
DROP TABLE IF EXISTS public.quotation_ai_insights CASCADE;

-- [033] quotation_drafts - 报价单通过status字段区分草稿，不需要单独表
DROP TABLE IF EXISTS public.quotation_drafts CASCADE;

-- [035] quotation_pricing_history - 报价历史功能未实现
DROP TABLE IF EXISTS public.quotation_pricing_history CASCADE;

-- [044] quotation_service_inquiries - 报价服务询价功能未实现
DROP TABLE IF EXISTS public.quotation_service_inquiries CASCADE;

