-- ==========================================
-- Migration: 60
-- Add sku and part_number columns to rfq_quotation_items
-- ==========================================

-- 添加 SKU 列
ALTER TABLE rfq_quotation_items
ADD COLUMN IF NOT EXISTS sku TEXT;

-- 添加 Part Number 列
ALTER TABLE rfq_quotation_items
ADD COLUMN IF NOT EXISTS part_number TEXT;

-- 创建 SKU 索引（提高查询性能）
CREATE INDEX IF NOT EXISTS idx_rfq_quotation_items_sku 
ON rfq_quotation_items (sku) 
WHERE sku IS NOT NULL;

-- 从 RFQ 产品明细回填 SKU 和 Part Number（如果有关联）
UPDATE rfq_quotation_items AS rqi
SET 
  sku = ri.sku,
  part_number = ri.part_number
FROM rfq_quotations AS rq
JOIN rfq_items AS ri ON ri.rfq_id = rq.rfq_id
WHERE rqi.quotation_id = rq.id
  AND rqi.sku IS NULL
  AND ri.sku IS NOT NULL
  AND (
    ri.product_name = rqi.product_name 
    OR ri.product_id = rqi.product_id
  );

-- 验证更新结果
DO $$
DECLARE
  total_items INTEGER;
  items_with_sku INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_items FROM rfq_quotation_items;
  SELECT COUNT(*) INTO items_with_sku FROM rfq_quotation_items WHERE sku IS NOT NULL;
  
  RAISE NOTICE 'Migration complete:';
  RAISE NOTICE '  Total quotation items: %', total_items;
  RAISE NOTICE '  Items with SKU: %', items_with_sku;
  RAISE NOTICE '  Items without SKU: %', total_items - items_with_sku;
END $$;
