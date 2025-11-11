-- ==========================================
-- 审计日志系统
-- ==========================================
-- 记录所有配置表的修改操作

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

-- 创建索引以提升查询性能
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON public.audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id ON public.audit_logs(record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);

-- 启用 RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 创建策略：所有认证用户可以查看审计日志
CREATE POLICY "Authenticated users can view audit logs" 
    ON public.audit_logs FOR SELECT 
    USING (auth.role() = 'authenticated');

-- 创建策略：只有系统可以插入审计日志（通过触发器）
CREATE POLICY "System can insert audit logs" 
    ON public.audit_logs FOR INSERT 
    WITH CHECK (true);

-- ==========================================
-- 审计日志触发器函数
-- ==========================================

CREATE OR REPLACE FUNCTION public.audit_log_trigger()
RETURNS TRIGGER AS $$
DECLARE
    changed_fields TEXT[];
    old_json JSONB;
    new_json JSONB;
BEGIN
    -- 将 OLD 和 NEW 转换为 JSONB
    IF TG_OP = 'DELETE' THEN
        old_json := to_jsonb(OLD);
        new_json := NULL;
    ELSIF TG_OP = 'INSERT' THEN
        old_json := NULL;
        new_json := to_jsonb(NEW);
    ELSE -- UPDATE
        old_json := to_jsonb(OLD);
        new_json := to_jsonb(NEW);
        
        -- 找出变化的字段
        SELECT ARRAY_AGG(key)
        INTO changed_fields
        FROM jsonb_each(old_json)
        WHERE old_json->key IS DISTINCT FROM new_json->key
        AND key NOT IN ('updated_at'); -- 排除自动更新的字段
    END IF;

    -- 插入审计日志
    INSERT INTO public.audit_logs (
        table_name,
        record_id,
        action,
        old_data,
        new_data,
        changed_fields,
        user_id,
        user_email
    ) VALUES (
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        TG_OP,
        old_json,
        new_json,
        changed_fields,
        auth.uid(),
        auth.email()
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- 为所有配置表添加审计触发器
-- ==========================================

-- Ports
DROP TRIGGER IF EXISTS audit_ports_trigger ON public.ports;
CREATE TRIGGER audit_ports_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.ports
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Incoterms
DROP TRIGGER IF EXISTS audit_incoterms_trigger ON public.incoterms;
CREATE TRIGGER audit_incoterms_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.incoterms
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Shipping Methods
DROP TRIGGER IF EXISTS audit_shipping_methods_trigger ON public.shipping_methods;
CREATE TRIGGER audit_shipping_methods_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.shipping_methods
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Payment Terms
DROP TRIGGER IF EXISTS audit_payment_terms_trigger ON public.payment_terms;
CREATE TRIGGER audit_payment_terms_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.payment_terms
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Packing Types
DROP TRIGGER IF EXISTS audit_packing_types_trigger ON public.packing_types;
CREATE TRIGGER audit_packing_types_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.packing_types
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Container Types
DROP TRIGGER IF EXISTS audit_container_types_trigger ON public.container_types;
CREATE TRIGGER audit_container_types_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.container_types
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Certifications
DROP TRIGGER IF EXISTS audit_certifications_trigger ON public.certifications;
CREATE TRIGGER audit_certifications_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.certifications
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Trade Types
DROP TRIGGER IF EXISTS audit_trade_types_trigger ON public.trade_types;
CREATE TRIGGER audit_trade_types_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.trade_types
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Units of Measurement
DROP TRIGGER IF EXISTS audit_units_of_measurement_trigger ON public.units_of_measurement;
CREATE TRIGGER audit_units_of_measurement_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.units_of_measurement
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Insurance Types
DROP TRIGGER IF EXISTS audit_insurance_types_trigger ON public.insurance_types;
CREATE TRIGGER audit_insurance_types_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.insurance_types
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Shipping Lines
DROP TRIGGER IF EXISTS audit_shipping_lines_trigger ON public.shipping_lines;
CREATE TRIGGER audit_shipping_lines_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.shipping_lines
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- Customs Documents
DROP TRIGGER IF EXISTS audit_customs_documents_trigger ON public.customs_documents;
CREATE TRIGGER audit_customs_documents_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.customs_documents
    FOR EACH ROW EXECUTE FUNCTION public.audit_log_trigger();

-- ==========================================
-- 查询审计日志的辅助视图
-- ==========================================

CREATE OR REPLACE VIEW public.audit_logs_view AS
SELECT 
    al.id,
    al.table_name,
    al.record_id,
    al.action,
    al.old_data,
    al.new_data,
    al.changed_fields,
    al.user_id,
    al.user_email,
    al.created_at,
    -- 提取记录名称（如果有）
    COALESCE(
        al.new_data->>'name',
        al.old_data->>'name',
        al.new_data->>'code',
        al.old_data->>'code'
    ) as record_name
FROM public.audit_logs al
ORDER BY al.created_at DESC;

-- 授予视图访问权限
GRANT SELECT ON public.audit_logs_view TO authenticated;

-- 完成提示
DO $$
BEGIN
    RAISE NOTICE '✅ 审计日志系统创建完成！';
    RAISE NOTICE '📋 功能：';
    RAISE NOTICE '  - 自动记录所有配置表的增删改操作';
    RAISE NOTICE '  - 记录操作用户、时间、修改前后数据';
    RAISE NOTICE '  - 记录具体变化的字段';
    RAISE NOTICE '  - 提供查询视图 audit_logs_view';
    RAISE NOTICE '';
    RAISE NOTICE '🔍 查询示例：';
    RAISE NOTICE '  SELECT * FROM audit_logs_view LIMIT 10;';
    RAISE NOTICE '  SELECT * FROM audit_logs WHERE table_name = ''ports'';';
    RAISE NOTICE '  SELECT * FROM audit_logs WHERE user_email = ''user@example.com'';';
END $$;
