-- ==================== 为 rfqs 表添加 items 字段 ====================
-- 生成时间：2025-11-27
-- 说明：修复 "Could not find the 'items' column of 'rfqs'" 错误
-- 注意：items 字段作为向后兼容，实际产品明细应存储在 rfq_items 表中

-- ==================== 添加字段 ====================

-- 为 rfqs 表添加 items JSONB 字段
ALTER TABLE public.rfqs 
ADD COLUMN IF NOT EXISTS items JSONB DEFAULT '[]'::jsonb;

-- ==================== 添加注释 ====================

COMMENT ON COLUMN public.rfqs.items IS '产品明细数组（向后兼容），建议使用 rfq_items 表存储产品明细';

-- ==================== 验证 ====================

DO $$
DECLARE
    items_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'rfqs' 
        AND column_name = 'items'
    ) INTO items_exists;
    
    IF items_exists THEN
        RAISE NOTICE '=== rfqs 表字段更新完成 ===';
        RAISE NOTICE '✅ items (JSONB) 字段已添加';
        RAISE NOTICE '⚠️ 注意：items 仅用于向后兼容，建议使用 rfq_items 表';
    ELSE
        RAISE WARNING '⚠️ items 字段添加失败';
    END IF;
END $$;
