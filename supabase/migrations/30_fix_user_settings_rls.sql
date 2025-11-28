-- ==================== 修复 user_settings 表的 RLS 策略 ====================
-- 问题：user_settings 表缺少 RLS 策略，导致用户无法访问自己的设置
-- 解决方案：启用 RLS 并添加相应的访问策略

-- 启用 RLS
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- 允许用户查看自己的设置
DROP POLICY IF EXISTS "Users can view own settings" ON public.user_settings;
CREATE POLICY "Users can view own settings" ON public.user_settings
    FOR SELECT 
    USING (auth.uid() = user_id);

-- 允许用户创建自己的设置
DROP POLICY IF EXISTS "Users can insert own settings" ON public.user_settings;
CREATE POLICY "Users can insert own settings" ON public.user_settings
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

-- 允许用户更新自己的设置
DROP POLICY IF EXISTS "Users can update own settings" ON public.user_settings;
CREATE POLICY "Users can update own settings" ON public.user_settings
    FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 允许用户删除自己的设置
DROP POLICY IF EXISTS "Users can delete own settings" ON public.user_settings;
CREATE POLICY "Users can delete own settings" ON public.user_settings
    FOR DELETE 
    USING (auth.uid() = user_id);

-- 添加表注释
COMMENT ON POLICY "Users can view own settings" ON public.user_settings IS '允许用户查看自己的设置记录';
COMMENT ON POLICY "Users can insert own settings" ON public.user_settings IS '允许用户创建自己的设置记录';
COMMENT ON POLICY "Users can update own settings" ON public.user_settings IS '允许用户更新自己的设置记录';
COMMENT ON POLICY "Users can delete own settings" ON public.user_settings IS '允许用户删除自己的设置记录';
