-- =====================================================
-- 给 rfq_suppliers 表添加 quotation 字段（临时解决方案）
-- 创建时间: 2024-11-27
-- 说明: 支持现有代码在迁移到 rfq_quotations 表之前能够工作
-- TODO: 长期应该重构代码使用 rfq_quotations 表
-- =====================================================

-- 添加 quotation JSONB 字段
ALTER TABLE public.rfq_suppliers 
ADD COLUMN IF NOT EXISTS quotation JSONB;

-- 添加 quotation 字段索引
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_quotation 
ON public.rfq_suppliers USING gin(quotation);

-- 添加注释
COMMENT ON COLUMN public.rfq_suppliers.quotation IS 
'临时字段：存储供应商报价 JSONB 数据。
结构示例：
{
  "total_price": 10000,
  "currency": "USD",
  "items": [...],
  "delivery_time": "30 days",
  "payment_terms": "30% deposit, 70% before shipment"
}
注意：这是临时方案，长期应使用 rfq_quotations 表';
