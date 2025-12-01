-- 检查报价单货币设置

-- 1. 查看指定报价单的货币信息
SELECT 
  id,
  quotation_number as 报价单号,
  customer_name as 客户名称,
  currency as 货币,
  exchange_rate as 汇率,
  total_amount as 总金额,
  created_at as 创建时间,
  updated_at as 更新时间
FROM quotations 
WHERE id = 'YOUR_QUOTATION_ID'  -- 替换为实际的报价单ID
OR quotation_number LIKE '%QT-%';  -- 或者通过报价单号查找

-- 2. 查看客户的默认货币（如果有的话）
SELECT 
  c.id,
  c.company_name as 客户名称,
  c.billing_currency as 客户默认货币,
  q.quotation_number as 报价单号,
  q.currency as 报价单货币,
  CASE 
    WHEN c.billing_currency = q.currency THEN '✅ 一致'
    WHEN c.billing_currency IS NULL THEN '⚠️ 客户未设置默认货币'
    ELSE '❌ 不一致'
  END as 货币匹配状态
FROM quotations q
LEFT JOIN customers c ON q.customer_id = c.id
WHERE q.id = 'YOUR_QUOTATION_ID';  -- 替换为实际的报价单ID

-- 3. 查看所有报价单的货币分布
SELECT 
  currency as 货币,
  COUNT(*) as 数量,
  STRING_AGG(DISTINCT customer_name, ', ') as 客户列表
FROM quotations
GROUP BY currency
ORDER BY COUNT(*) DESC;

-- 4. 如果货币为NULL，更新为USD
UPDATE quotations 
SET currency = 'USD'
WHERE id = 'YOUR_QUOTATION_ID'  -- 替换为实际的报价单ID
AND currency IS NULL;

-- 5. 查看特定客户的所有报价单货币
SELECT 
  quotation_number as 报价单号,
  currency as 货币,
  total_amount as 总金额,
  created_at as 创建时间
FROM quotations
WHERE customer_name = 'Machinery Import Project'  -- 替换为实际的客户名称
ORDER BY created_at DESC;
