-- =====================================================
-- 为 rfqs 表添加 sent_at 字段
-- 创建时间: 2024-11-27
-- 说明: 添加 sent_at 字段用于记录RFQ发送时间
-- =====================================================

-- 添加 sent_at 字段到 rfqs 表
ALTER TABLE public.rfqs 
ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ;

-- 添加索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_rfqs_sent_at ON public.rfqs(sent_at DESC);

-- 添加注释
COMMENT ON COLUMN public.rfqs.sent_at IS 'RFQ发送时间，当状态变为sent时自动设置';

-- =====================================================
-- 迁移完成
-- =====================================================
