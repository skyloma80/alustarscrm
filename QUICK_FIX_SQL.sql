-- ==================== WedoCRM RLS 快速修复 SQL ====================
-- 直接复制此文件内容到 Supabase Dashboard 执行
-- 访问：https://app.supabase.com → 您的项目 → SQL Editor → New Query
-- =====================================================================

-- ==================== 修复 user_settings 表 ====================

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own settings" ON public.user_settings;
CREATE POLICY "Users can view own settings" ON public.user_settings
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own settings" ON public.user_settings;
CREATE POLICY "Users can insert own settings" ON public.user_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own settings" ON public.user_settings;
CREATE POLICY "Users can update own settings" ON public.user_settings
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own settings" ON public.user_settings;
CREATE POLICY "Users can delete own settings" ON public.user_settings
    FOR DELETE USING (auth.uid() = user_id);

-- ==================== 修复 customers 表 ====================

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can manage customers" ON public.customers;
CREATE POLICY "Authenticated users can manage customers" ON public.customers
    FOR ALL USING (auth.role() = 'authenticated');

-- ==================== 修复 customer_contacts 表 ====================

ALTER TABLE public.customer_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can manage customer contacts" ON public.customer_contacts;
CREATE POLICY "Authenticated users can manage customer contacts" ON public.customer_contacts
    FOR ALL USING (auth.role() = 'authenticated');

-- ==================== 修复其他常用表 ====================

-- suppliers 表
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access suppliers" ON public.suppliers;
CREATE POLICY "Authenticated users full access suppliers" ON public.suppliers 
    FOR ALL USING (auth.role() = 'authenticated');

-- products 表
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access products" ON public.products;
CREATE POLICY "Authenticated users full access products" ON public.products 
    FOR ALL USING (auth.role() = 'authenticated');

-- projects 表
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access projects" ON public.projects;
CREATE POLICY "Authenticated users full access projects" ON public.projects 
    FOR ALL USING (auth.role() = 'authenticated');

-- ai_agents 表
ALTER TABLE public.ai_agents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access ai_agents" ON public.ai_agents;
CREATE POLICY "Authenticated users full access ai_agents" ON public.ai_agents 
    FOR ALL USING (auth.role() = 'authenticated');

-- agent_prompts 表
ALTER TABLE public.agent_prompts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access agent_prompts" ON public.agent_prompts;
CREATE POLICY "Authenticated users full access agent_prompts" ON public.agent_prompts 
    FOR ALL USING (auth.role() = 'authenticated');

-- ==================== 完成提示 ====================
-- 执行完成后：
-- 1. 刷新您的应用页面
-- 2. User Settings 页面应该可以正常访问
-- 3. Customers 页面应该可以正常加载
-- 4. 其他页面也应该恢复正常
-- =====================================================================
