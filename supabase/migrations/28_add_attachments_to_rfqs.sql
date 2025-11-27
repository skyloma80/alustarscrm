-- ==================== 为 rfqs 表添加 attachments 字段 ====================
-- 生成时间：2025-11-27
-- 说明：修复 "Could not find the 'attachments' column of 'rfqs'" 错误

-- ==================== 添加字段 ====================

-- 为 rfqs 表添加 attachments 字段（如果不存在）
ALTER TABLE public.rfqs 
ADD COLUMN IF NOT EXISTS attachments TEXT[] DEFAULT '{}';

-- 为 rfqs 表添加其他可能缺失的字段
ALTER TABLE public.rfqs
ADD COLUMN IF NOT EXISTS issue_date DATE,
ADD COLUMN IF NOT EXISTS response_deadline DATE,
ADD COLUMN IF NOT EXISTS required_by_date DATE,
ADD COLUMN IF NOT EXISTS special_instructions TEXT,
ADD COLUMN IF NOT EXISTS port_of_loading TEXT,
ADD COLUMN IF NOT EXISTS port_of_destination TEXT,
ADD COLUMN IF NOT EXISTS items JSONB DEFAULT '[]'::jsonb;

-- ==================== 添加注释 ====================

COMMENT ON COLUMN public.rfqs.attachments IS '附件数组，存储相关文档的URL或文件路径';
COMMENT ON COLUMN public.rfqs.issue_date IS 'RFQ发布日期';
COMMENT ON COLUMN public.rfqs.response_deadline IS '供应商响应截止日期';
COMMENT ON COLUMN public.rfqs.required_by_date IS '客户要求的交货日期';
COMMENT ON COLUMN public.rfqs.special_instructions IS '特殊说明和要求';
COMMENT ON COLUMN public.rfqs.port_of_loading IS '装货港';
COMMENT ON COLUMN public.rfqs.port_of_destination IS '目的港';

-- ==================== 验证 ====================

DO $$
DECLARE
    attachments_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'rfqs' 
        AND column_name = 'attachments'
    ) INTO attachments_exists;
    
    IF attachments_exists THEN
        RAISE NOTICE '=== rfqs 表字段更新完成 ===';
        RAISE NOTICE '✅ attachments 字段已添加';
        RAISE NOTICE '✅ issue_date 字段已添加';
        RAISE NOTICE '✅ response_deadline 字段已添加';
        RAISE NOTICE '✅ required_by_date 字段已添加';
        RAISE NOTICE '✅ special_instructions 字段已添加';
        RAISE NOTICE '✅ port_of_loading 字段已添加';
        RAISE NOTICE '✅ port_of_destination 字段已添加';
    ELSE
        RAISE WARNING '⚠️ attachments 字段添加失败';
    END IF;
END $$;
