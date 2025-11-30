-- 检查产品表中SKU和Part Number的情况
-- 运行这个查询来诊断问题

-- 1. 查看所有产品的SKU和Part Number情况
SELECT 
  id,
  name,
  sku,
  part_number,
  CASE 
    WHEN sku IS NULL OR sku = '' THEN '❌ SKU为空'
    ELSE '✅ 有SKU'
  END as sku_status,
  CASE 
    WHEN part_number IS NULL OR part_number = '' THEN '❌ Part Number为空'
    ELSE '✅ 有Part Number'
  END as pn_status
FROM products
ORDER BY created_at DESC
LIMIT 20;

-- 2. 统计有多少产品缺少SKU
SELECT 
  COUNT(*) as total_products,
  COUNT(CASE WHEN sku IS NULL OR sku = '' THEN 1 END) as missing_sku,
  COUNT(CASE WHEN part_number IS NULL OR part_number = '' THEN 1 END) as missing_part_number
FROM products;

-- 3. 查看你最近创建的RFQ中的产品信息
SELECT 
  r.rfq_number,
  r.title,
  jsonb_array_elements(r.items) as item_data
FROM rfq_records r
ORDER BY r.created_at DESC
LIMIT 1;
