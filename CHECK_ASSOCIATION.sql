-- 关键诊断SQL：检查quotation_items和products的关联
-- 请将 YOUR_QUOTATION_ID 替换为实际的报价单ID

-- ==========================================
-- 查询1：检查quotation_items中是否有product_id
-- ==========================================
SELECT 
  product_name as 产品名称,
  product_id as 产品ID,
  description as quotation_items中的描述,
  CASE 
    WHEN product_id IS NULL THEN '❌ 无product_id - 这是问题所在！'
    WHEN product_id IS NOT NULL THEN '✅ 有product_id: ' || product_id
  END as 关联状态
FROM quotation_items 
WHERE quotation_id = 'YOUR_QUOTATION_ID'
ORDER BY sort_order;

-- ==========================================
-- 查询4：联合查询查看完整关联情况
-- ==========================================
SELECT 
  qi.product_name as 报价单产品名,
  qi.product_id as QI的product_id,
  p.id as Products的ID,
  p.part_number as Part_Number,
  p.description as Description,
  p.weight as Weight,
  p.volume as Volume,
  CASE 
    WHEN qi.product_id IS NULL THEN '❌ quotation_items无product_id（手动添加）'
    WHEN p.id IS NULL THEN '❌ products表找不到（ID不匹配）'
    ELSE '✅ 关联正常'
  END as 诊断
FROM quotation_items qi
LEFT JOIN products p ON qi.product_id = p.id
WHERE qi.quotation_id = 'YOUR_QUOTATION_ID'
ORDER BY qi.sort_order;
