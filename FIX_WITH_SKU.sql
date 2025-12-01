-- 使用SKU建立关联的诊断和修复SQL

-- ==========================================
-- 1. 检查quotation_items中是否有SKU（从cost_info中）
-- ==========================================
SELECT 
  product_name as 产品名称,
  product_id as 当前product_id,
  cost_info->>'sku' as 从cost_info获取的SKU,
  CASE 
    WHEN product_id IS NULL AND cost_info->>'sku' IS NOT NULL THEN '✅ 有SKU，可以建立关联'
    WHEN product_id IS NULL AND cost_info->>'sku' IS NULL THEN '❌ 无SKU，无法自动关联'
    WHEN product_id IS NOT NULL THEN '✅ 已有product_id'
  END as 状态
FROM quotation_items 
WHERE quotation_id = 'YOUR_QUOTATION_ID'
ORDER BY sort_order;

-- ==========================================
-- 2. 通过SKU找到对应的产品ID
-- ==========================================
SELECT 
  qi.product_name as 报价单产品名,
  qi.cost_info->>'sku' as SKU,
  p.id as 匹配到的产品ID,
  p.name as 产品名,
  p.part_number,
  p.description
FROM quotation_items qi
LEFT JOIN products p ON p.sku = qi.cost_info->>'sku'
WHERE qi.quotation_id = 'YOUR_QUOTATION_ID'
ORDER BY qi.sort_order;

-- ==========================================
-- 3. 自动建立关联（通过SKU）
-- ==========================================
-- 这个SQL会根据SKU自动更新product_id
UPDATE quotation_items qi
SET product_id = p.id
FROM products p
WHERE qi.quotation_id = 'YOUR_QUOTATION_ID'
  AND qi.cost_info->>'sku' = p.sku
  AND qi.product_id IS NULL;  -- 只更新没有product_id的记录

-- ==========================================
-- 4. 验证关联结果
-- ==========================================
SELECT 
  qi.product_name as 产品名称,
  qi.product_id as 关联的product_id,
  qi.cost_info->>'sku' as SKU,
  p.name as Products表产品名,
  p.part_number as Part_Number,
  p.description as Description,
  CASE 
    WHEN qi.product_id IS NULL THEN '❌ 未关联'
    WHEN p.id IS NULL THEN '❌ product_id无效'
    ELSE '✅ 关联成功'
  END as 状态
FROM quotation_items qi
LEFT JOIN products p ON qi.product_id = p.id
WHERE qi.quotation_id = 'YOUR_QUOTATION_ID'
ORDER BY qi.sort_order;

-- ==========================================
-- 5. 完整的修复和验证流程（全部执行）
-- ==========================================

-- Step 1: 检查当前状态
SELECT 
  product_name,
  product_id,
  cost_info->>'sku' as sku
FROM quotation_items 
WHERE quotation_id = 'YOUR_QUOTATION_ID';

-- Step 2: 建立关联
UPDATE quotation_items qi
SET product_id = p.id
FROM products p
WHERE qi.quotation_id = 'YOUR_QUOTATION_ID'
  AND qi.cost_info->>'sku' = p.sku
  AND qi.product_id IS NULL;

-- Step 3: 验证结果
SELECT 
  qi.product_name,
  qi.product_id,
  p.part_number,
  p.description,
  p.weight,
  p.volume
FROM quotation_items qi
LEFT JOIN products p ON qi.product_id = p.id
WHERE qi.quotation_id = 'YOUR_QUOTATION_ID';
