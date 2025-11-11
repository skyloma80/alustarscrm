-- ==================== 配置表 RLS 策略 ====================
-- 为外贸基础数据配置表添加行级安全策略
-- 允许所有认证用户管理配置数据

-- 启用 RLS
ALTER TABLE public.ports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incoterms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packing_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.container_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units_of_measurement ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customs_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 创建策略：所有认证用户可以管理配置表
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

-- 用户设置：用户只能管理自己的设置
CREATE POLICY "Users can view own settings" 
    ON public.user_settings FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" 
    ON public.user_settings FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" 
    ON public.user_settings FOR UPDATE 
    USING (auth.uid() = user_id);

-- 系统设置：所有认证用户可以查看，但只有管理员可以修改
-- 注意：这里暂时允许所有认证用户管理，后续可以根据角色进行细化
CREATE POLICY "Authenticated users can manage system_settings" 
    ON public.system_settings FOR ALL 
    USING (auth.role() = 'authenticated');
