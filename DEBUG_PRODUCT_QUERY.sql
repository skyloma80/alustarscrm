-- 诊断SQL：检查产品数据加载问题
-- 请在Supabase SQL编辑器中运行这些查询

-- ==========================================
-- 1. 检查quotation_items中的数据
-- ==========================================
SELECT 
  id,
  product_id,
  product_name,
  description,
  CASE 
    WHEN product_id IS NULL THEN '❌ 无product_id（手动添加）'
    WHEN product_id IS NOT NULL THEN '✅ 有product_id'
  END as 状态
FROM quotation_items 
WHERE quotation_id = 'YOUR_QUOTATION_ID_HERE'  -- 替换为实际的报价单ID
ORDER BY sort_order;

-- ==========================================
-- 2. 检查products表中是否有对应的产品
-- ==========================================
-- 先运行上面的查询，获取product_id列表，然后替换下面的IN子句
SELECT 
  id,
  sku,
  part_number,
  description,
  weight,
  volume,
  name,
  status
FROM products 
WHERE id IN (
  SELECT DISTINCT product_id 
  FROM quotation_items 
  WHERE quotation_id = 'YOUR_QUOTATION_ID_HERE'  -- 替换为实际的报价单ID
  AND product_id IS NOT NULL
);

-- ==========================================
-- 3. 检查SKU为"DDD"的产品
-- ==========================================
SELECT 
  id,
  sku,
  part_number,
  description,
  weight,
  volume,
  name,
  name_cn,
  status,
  created_at,
  updated_at
FROM products 
WHERE sku = 'PRD-2025-2026' OR name = 'DDD' OR name_cn = 'ddd'
LIMIT 5;

-- ==========================================
-- 4. 联合查询：查看quotation_items和products的关联情况
-- ==========================================
SELECT 
  qi.product_name as 报价单中的产品名,
  qi.product_id as quotation_items的product_id,
  qi.description as quotation_items中的描述,
  p.id as products表中的id,
  p.name as products表中的产品名,
  p.part_number as products表中的part_number,
  p.description as products表中的description,
  p.weight as products表中的weight,
  p.volume as products表中的volume,
  CASE 
    WHEN qi.product_id IS NULL THEN '❌ quotation_items中无product_id'
    WHEN p.id IS NULL THEN '❌ products表中找不到对应产品'
    WHEN p.part_number IS NULL THEN '⚠️ products表中part_number为空'
    WHEN p.description IS NULL THEN '⚠️ products表中description为空'
    ELSE '✅ 数据完整'
  END as 诊断结果
FROM quotation_items qi
LEFT JOIN products p ON qi.product_id = p.id
WHERE qi.quotation_id = 'YOUR_QUOTATION_ID_HERE'  -- 替换为实际的报价单ID
ORDER BY qi.sort_order;

-- ==========================================
-- 5. 检查产品的完整信息
-- ==========================================
SELECT 
  id,
  sku,
  part_number,
  name,
  name_cn,
  description,
  description_cn,
  weight,
  volume,
  status,
  CASE 
    WHEN part_number IS NULL OR part_number = '' THEN '❌ part_number为空'
    ELSE '✅ ' || part_number
  END as part_number_状态,
  CASE 
    WHEN description IS NULL OR description = '' THEN '❌ description为空'
    ELSE '✅ ' || LEFT(description, 20) || '...'
  END as description_状态,
  CASE 
    WHEN weight IS NULL THEN '❌ weight为空'
    ELSE '✅ ' || weight::text || ' kg'
  END as weight_状态,
  CASE 
    WHEN volume IS NULL THEN '❌ volume为空'
    ELSE '✅ ' || volume::text || ' m³'
  END as volume_状态
FROM products 
WHERE sku = 'PRD-2025-2026' OR name = 'DDD'
LIMIT 1;

-- ==========================================
-- 6. 快速修复SQL（如果发现问题）
-- ==========================================
-- 如果products表中有数据，但quotation_items中没有product_id关联
-- 可以运行以下SQL来建立关联（请先确认产品ID）

-- 第一步：找到产品ID
-- SELECT id, sku, name FROM products WHERE name = 'DDD';

-- 第二步：更新quotation_items（替换下面的product_id）
-- UPDATE quotation_items 
-- SET product_id = 'PRODUCT_ID_FROM_STEP_1'
-- WHERE quotation_id = 'YOUR_QUOTATION_ID_HERE'
-- AND product_name = 'DDD'
-- AND product_id IS NULL;

-- ==========================================
-- 说明
-- ==========================================
-- 1. 将所有 'YOUR_QUOTATION_ID_HERE' 替换为实际的报价单ID
-- 2. 运行查询1-5来诊断问题
-- 3. 根据诊断结果，使用查询6来修复数据
-- 4. 修复后刷新报价单页面验证
