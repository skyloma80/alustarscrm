-- 验证 rfq_quotation_items 表是否有 sku 和 part_number 列

-- 查看表结构
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'rfq_quotation_items'
  AND column_name IN ('sku', 'part_number')
ORDER BY ordinal_position;

-- 如果返回结果，说明列已经存在
-- 如果没有结果，说明列不存在，需要重新运行 migration
