-- =====================================================
-- 完整数据库重置脚本
-- 包括清理 schema_migrations 表
-- 仅用于开发环境！
-- =====================================================

-- ⚠️ 警告：此脚本会删除所有数据和 migration 记录！

BEGIN;

-- ==================== 第一步：清理 migration 记录 ====================
-- 这样可以重新运行所有 migrations
TRUNCATE TABLE supabase_migrations.schema_migrations CASCADE;

-- ==================== 第二步：删除所有业务数据 ====================
-- 按依赖顺序删除

-- 联系人表（子表）
TRUNCATE TABLE IF EXISTS public.supplier_contacts CASCADE;
TRUNCATE TABLE IF EXISTS public.customer_contacts CASCADE;
TRUNCATE TABLE IF EXISTS public.supplier_bank_accounts CASCADE;

-- 业务数据表
TRUNCATE TABLE IF EXISTS public.workflow_actions CASCADE;
TRUNCATE TABLE IF EXISTS public.workflow_node_instances CASCADE;
TRUNCATE TABLE IF EXISTS public.workflow_instances CASCADE;
TRUNCATE TABLE IF EXISTS public.workflow_definitions CASCADE;
TRUNCATE TABLE IF EXISTS public.notifications CASCADE;
TRUNCATE TABLE IF EXISTS public.approvals CASCADE;
TRUNCATE TABLE IF EXISTS public.approval_flows CASCADE;
TRUNCATE TABLE IF EXISTS public.purchase_order_items CASCADE;
TRUNCATE TABLE IF EXISTS public.purchase_orders CASCADE;
TRUNCATE TABLE IF EXISTS public.payments CASCADE;
TRUNCATE TABLE IF EXISTS public.invoices CASCADE;
TRUNCATE TABLE IF EXISTS public.samples CASCADE;
TRUNCATE TABLE IF EXISTS public.order_items CASCADE;
TRUNCATE TABLE IF EXISTS public.orders CASCADE;
TRUNCATE TABLE IF EXISTS public.quotation_costs CASCADE;
TRUNCATE TABLE IF EXISTS public.quotation_items CASCADE;
TRUNCATE TABLE IF EXISTS public.quotations CASCADE;
TRUNCATE TABLE IF EXISTS public.logistics_quotes CASCADE;
TRUNCATE TABLE IF EXISTS public.logistics_inquiries CASCADE;
TRUNCATE TABLE IF EXISTS public.rfq_supplier_records CASCADE;
TRUNCATE TABLE IF EXISTS public.rfq_records CASCADE;
TRUNCATE TABLE IF EXISTS public.project_profit_details CASCADE;
TRUNCATE TABLE IF EXISTS public.project_profit_reports CASCADE;
TRUNCATE TABLE IF EXISTS public.project_costs CASCADE;
TRUNCATE TABLE IF EXISTS public.projects CASCADE;
TRUNCATE TABLE IF EXISTS public.products CASCADE;
TRUNCATE TABLE IF EXISTS public.product_categories CASCADE;
TRUNCATE TABLE IF EXISTS public.suppliers CASCADE;
TRUNCATE TABLE IF EXISTS public.customers CASCADE;
TRUNCATE TABLE IF EXISTS public.leads CASCADE;

-- 配置表
TRUNCATE TABLE IF EXISTS public.logistics_suppliers CASCADE;
TRUNCATE TABLE IF EXISTS public.payment_reconciliations CASCADE;
TRUNCATE TABLE IF EXISTS public.exceptions CASCADE;
TRUNCATE TABLE IF EXISTS public.ports CASCADE;
TRUNCATE TABLE IF EXISTS public.incoterms CASCADE;
TRUNCATE TABLE IF EXISTS public.shipping_methods CASCADE;
TRUNCATE TABLE IF EXISTS public.payment_terms CASCADE;
TRUNCATE TABLE IF EXISTS public.units_of_measurement CASCADE;
TRUNCATE TABLE IF EXISTS public.container_types CASCADE;
TRUNCATE TABLE IF EXISTS public.certifications CASCADE;

COMMIT;

-- ==================== 完成 ====================
-- 数据库已完全清空
-- Migration 记录已清除
-- 
-- 下一步：
-- 1. 重新运行所有 migrations（通过 Supabase Dashboard 或 CLI）
-- 2. 执行 seeds/config_data.sql
-- 3. 执行 seeds/suppliers_data.sql
-- 4. 执行 seeds/customers_data.sql
-- =====================================================

SELECT 'Database reset completed. Please re-run migrations.' as status;
