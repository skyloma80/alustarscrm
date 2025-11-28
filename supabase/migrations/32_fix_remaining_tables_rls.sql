-- ==================== 修复剩余业务表的 RLS 策略 ====================
-- 只包含还没有 RLS 策略的表

-- ==================== 客户管理表 ====================

-- customers 表
ALTER TABLE IF EXISTS public.customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view customers" ON public.customers;
CREATE POLICY "Authenticated users can view customers" ON public.customers
    FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can insert customers" ON public.customers;
CREATE POLICY "Authenticated users can insert customers" ON public.customers
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can update customers" ON public.customers;
CREATE POLICY "Authenticated users can update customers" ON public.customers
    FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can delete customers" ON public.customers;
CREATE POLICY "Authenticated users can delete customers" ON public.customers
    FOR DELETE USING (auth.role() = 'authenticated');

-- customer_contacts 表
ALTER TABLE IF EXISTS public.customer_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can manage customer contacts" ON public.customer_contacts;
CREATE POLICY "Authenticated users can manage customer contacts" ON public.customer_contacts
    FOR ALL USING (auth.role() = 'authenticated');

-- leads 表
ALTER TABLE IF EXISTS public.leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can manage leads" ON public.leads;
CREATE POLICY "Authenticated users can manage leads" ON public.leads
    FOR ALL USING (auth.role() = 'authenticated');

-- ==================== 供应商管理表 ====================

ALTER TABLE IF EXISTS public.suppliers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage suppliers" ON public.suppliers;
CREATE POLICY "Authenticated users can manage suppliers" ON public.suppliers
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.supplier_contacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage supplier contacts" ON public.supplier_contacts;
CREATE POLICY "Authenticated users can manage supplier contacts" ON public.supplier_contacts
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.supplier_bank_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage supplier bank accounts" ON public.supplier_bank_accounts;
CREATE POLICY "Authenticated users can manage supplier bank accounts" ON public.supplier_bank_accounts
    FOR ALL USING (auth.role() = 'authenticated');

-- ==================== 产品管理表 ====================

ALTER TABLE IF EXISTS public.product_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage product categories" ON public.product_categories;
CREATE POLICY "Authenticated users can manage product categories" ON public.product_categories
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage products" ON public.products;
CREATE POLICY "Authenticated users can manage products" ON public.products
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.products_projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage products_projects" ON public.products_projects;
CREATE POLICY "Authenticated users can manage products_projects" ON public.products_projects
    FOR ALL USING (auth.role() = 'authenticated');

-- ==================== 项目管理表 ====================

ALTER TABLE IF EXISTS public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage projects" ON public.projects;
CREATE POLICY "Authenticated users can manage projects" ON public.projects
    FOR ALL USING (auth.role() = 'authenticated');

-- project_documents 表（如果存在）
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'project_documents') THEN
        ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Authenticated users can manage project documents" ON public.project_documents;
        CREATE POLICY "Authenticated users can manage project documents" ON public.project_documents
            FOR ALL USING (auth.role() = 'authenticated');
    END IF;
END $$;

-- ==================== 配置表 ====================

ALTER TABLE IF EXISTS public.incoterms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage incoterms" ON public.incoterms;
CREATE POLICY "Authenticated users can manage incoterms" ON public.incoterms
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.payment_terms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage payment terms" ON public.payment_terms;
CREATE POLICY "Authenticated users can manage payment terms" ON public.payment_terms
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.shipping_methods ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage shipping methods" ON public.shipping_methods;
CREATE POLICY "Authenticated users can manage shipping methods" ON public.shipping_methods
    FOR ALL USING (auth.role() = 'authenticated');

-- currencies 表（如果存在）
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'currencies') THEN
        ALTER TABLE public.currencies ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Authenticated users can manage currencies" ON public.currencies;
        CREATE POLICY "Authenticated users can manage currencies" ON public.currencies
            FOR ALL USING (auth.role() = 'authenticated');
    END IF;
END $$;

-- ==================== AI Agent 表 ====================

ALTER TABLE IF EXISTS public.ai_agents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage ai_agents" ON public.ai_agents;
CREATE POLICY "Authenticated users can manage ai_agents" ON public.ai_agents
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.agent_prompts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage agent_prompts" ON public.agent_prompts;
CREATE POLICY "Authenticated users can manage agent_prompts" ON public.agent_prompts
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.agent_executions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage agent_executions" ON public.agent_executions;
CREATE POLICY "Authenticated users can manage agent_executions" ON public.agent_executions
    FOR ALL USING (auth.role() = 'authenticated');

-- ==================== 文档处理表 ====================

ALTER TABLE IF EXISTS public.document_processing_jobs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage document processing jobs" ON public.document_processing_jobs;
CREATE POLICY "Authenticated users can manage document processing jobs" ON public.document_processing_jobs
    FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE IF EXISTS public.extracted_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can manage extracted records" ON public.extracted_records;
CREATE POLICY "Authenticated users can manage extracted records" ON public.extracted_records
    FOR ALL USING (auth.role() = 'authenticated');
