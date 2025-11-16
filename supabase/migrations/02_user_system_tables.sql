-- ==================== 用户和系统管理表 ====================
-- 生成时间：2025-11-13
-- 包含：用户设置、系统设置、审计日志表
-- 无ALTER操作，纯净建表SQL

-- ==================== 用户设置表 ====================

-- 创建用户设置表
CREATE TABLE IF NOT EXISTS public.user_settings (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- SMTP邮件配置
    smtp_host TEXT,
    smtp_port INTEGER,
    smtp_user TEXT,
    smtp_pass TEXT,
    smtp_from TEXT,
    smtp_secure BOOLEAN DEFAULT false,
    
    -- RFQ邮件模板配置
    rfq_email_company_name TEXT,
    rfq_email_subject TEXT,
    rfq_email_greeting TEXT,
    rfq_email_intro TEXT,
    rfq_email_closing TEXT,
    rfq_email_signature TEXT,
    rfq_email_footer TEXT,
    
    -- 个人偏好设置
    language TEXT DEFAULT 'zh',
    timezone TEXT DEFAULT 'Asia/Shanghai',
    currency TEXT DEFAULT 'CNY',
    theme TEXT DEFAULT 'light',
    email_notifications BOOLEAN DEFAULT true,
    push_notifications BOOLEAN DEFAULT true,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 系统设置表 ====================

-- 创建系统设置表
CREATE TABLE IF NOT EXISTS public.system_settings (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 审计日志表 ====================

-- 创建审计日志表
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    table_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data JSONB,
    new_data JSONB,
    changed_fields TEXT[],
    user_id UUID REFERENCES auth.users(id),
    user_email TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 系统设置表索引
CREATE INDEX IF NOT EXISTS idx_system_settings_key ON public.system_settings(key);
CREATE INDEX IF NOT EXISTS idx_system_settings_category ON public.system_settings(category);

-- 审计日志表索引
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON public.audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id ON public.audit_logs(record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);

-- ==================== RLS 策略 ====================

-- 启用 RLS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 系统设置表 RLS 策略
-- 允许认证用户查看所有系统设置
CREATE POLICY "Authenticated users can view system settings" ON public.system_settings
    FOR SELECT 
    USING (auth.role() = 'authenticated');

-- 允许认证用户创建系统设置（通常只有管理员需要）
CREATE POLICY "Authenticated users can insert system settings" ON public.system_settings
    FOR INSERT 
    WITH CHECK (auth.role() = 'authenticated');

-- 允许认证用户更新系统设置（通常只有管理员需要）
CREATE POLICY "Authenticated users can update system settings" ON public.system_settings
    FOR UPDATE 
    USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

-- 允许认证用户删除系统设置（通常只有管理员需要）
CREATE POLICY "Authenticated users can delete system settings" ON public.system_settings
    FOR DELETE 
    USING (auth.role() = 'authenticated');

-- ==================== 表注释 ====================

COMMENT ON TABLE public.user_settings IS '用户个人设置表，包含SMTP配置、RFQ邮件模板、个人偏好等';
COMMENT ON TABLE public.system_settings IS '系统全局设置表，存储系统级配置信息';
COMMENT ON TABLE public.audit_logs IS '审计日志表，记录所有配置表的修改操作';
