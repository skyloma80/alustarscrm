-- 检查货币字段传递情况

-- 1. 检查 RFQ 的货币
SELECT 
  'RFQ' as type,
  rfq_number as number,
  currency,
  created_at
FROM rfqs
WHERE rfq_number LIKE 'RFQ-2025%'
ORDER BY created_at DESC
LIMIT 5;

-- 2. 检查报价单的货币（从RFQ转来的）
SELECT 
  'Quotation' as type,
  quotation_number as number,
  currency,
  rfq_id,
  created_at
FROM quotations
WHERE quotation_number LIKE 'QT-2025%'
ORDER BY created_at DESC
LIMIT 5;

-- 3. 检查订单的货币（从报价单转来的）
SELECT 
  'Order' as type,
  order_number as number,
  currency,
  quotation_id,
  created_at
FROM orders
WHERE order_number LIKE 'ORD-2025%'
ORDER BY created_at DESC
LIMIT 5;

-- 4. 完整追踪一个订单的货币传递路径
SELECT 
  o.order_number,
  o.currency as order_currency,
  q.quotation_number,
  q.currency as quotation_currency,
  r.rfq_number,
  r.currency as rfq_currency
FROM orders o
LEFT JOIN quotations q ON o.quotation_id = q.id
LEFT JOIN rfqs r ON q.rfq_id = r.id
WHERE o.order_number = 'ORD-2025-00003'  -- 替换为你的订单号
LIMIT 1;
