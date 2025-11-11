-- ==========================================
-- 快速修复：配置表 RLS 策略
-- ==========================================
-- 复制此文件内容到 Supabase Dashboard > SQL Editor 中执行
-- 或者运行: supabase migration up

-- 方法 1: 创建 RLS 策略（推荐用于生产环境）
-- ==========================================

-- 先删除可能存在的旧策略（避免冲突）
DROP POLICY IF EXISTS "Authenticated users can manage ports" ON public.ports;
DROP POLICY IF EXISTS "Authenticated users can manage incoterms" ON public.incoterms;
DROP POLICY IF EXISTS "Authenticated users can manage shipping_methods" ON public.shipping_methods;
DROP POLICY IF EXISTS "Authenticated users can manage payment_terms" ON public.payment_terms;
DROP POLICY IF EXISTS "Authenticated users can manage packing_types" ON public.packing_types;
DROP POLICY IF EXISTS "Authenticated users can manage container_types" ON public.container_types;
DROP POLICY IF EXISTS "Authenticated users can manage certifications" ON public.certifications;
DROP POLICY IF EXISTS "Authenticated users can manage trade_types" ON public.trade_types;
DROP POLICY IF EXISTS "Authenticated users can manage units_of_measurement" ON public.units_of_measurement;
DROP POLICY IF EXISTS "Authenticated users can manage insurance_types" ON public.insurance_types;
DROP POLICY IF EXISTS "Authenticated users can manage shipping_lines" ON public.shipping_lines;
DROP POLICY IF EXISTS "Authenticated users can manage customs_documents" ON public.customs_documents;
DROP POLICY IF EXISTS "Users can view own settings" ON public.user_settings;
DROP POLICY IF EXISTS "Users can insert own settings" ON public.user_settings;
DROP POLICY IF EXISTS "Users can update own settings" ON public.user_settings;
DROP POLICY IF EXISTS "Authenticated users can manage system_settings" ON public.system_settings;

-- 为所有配置表创建策略，允许认证用户管理
CREATE POLICY "Authenticated users can manage ports" 
    ON public.ports FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage incoterms" 
    ON public.incoterms FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage shipping_methods" 
    ON public.shipping_methods FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage payment_terms" 
    ON public.payment_terms FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage packing_types" 
    ON public.packing_types FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage container_types" 
    ON public.container_types FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage certifications" 
    ON public.certifications FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage trade_types" 
    ON public.trade_types FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage units_of_measurement" 
    ON public.units_of_measurement FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage insurance_types" 
    ON public.insurance_types FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage shipping_lines" 
    ON public.shipping_lines FOR ALL 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage customs_documents" 
    ON public.customs_documents FOR ALL 
    USING (auth.role() = 'authenticated');

-- 用户设置策略
CREATE POLICY "Users can view own settings" 
    ON public.user_settings FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" 
    ON public.user_settings FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" 
    ON public.user_settings FOR UPDATE 
    USING (auth.uid() = user_id);

-- 系统设置策略
CREATE POLICY "Authenticated users can manage system_settings" 
    ON public.system_settings FOR ALL 
    USING (auth.role() = 'authenticated');

-- ==========================================
-- 方法 2: 临时禁用 RLS（仅用于本地开发测试）
-- ==========================================
-- 如果你只是在本地测试，可以取消下面的注释来禁用 RLS
-- 警告：这会使数据库不安全，不要在生产环境使用！

/*
ALTER TABLE public.ports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.incoterms DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_methods DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_terms DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.packing_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.container_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.units_of_measurement DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_lines DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.customs_documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings DISABLE ROW LEVEL SECURITY;
*/

-- ==========================================
-- 验证策略是否创建成功
-- ==========================================
-- 执行下面的查询来检查策略

SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN (
    'ports', 'incoterms', 'shipping_methods', 'payment_terms',
    'packing_types', 'container_types', 'certifications', 'trade_types',
    'units_of_measurement', 'insurance_types', 'shipping_lines', 
    'customs_documents', 'user_settings', 'system_settings'
)
ORDER BY tablename, policyname;
