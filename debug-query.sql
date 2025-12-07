-- 调试查询：检查采购订单

-- 1. 检查是否有 project_id = test-project-001 的采购订单
SELECT 
  po_number, 
  project_id, 
  status, 
  created_at
FROM purchase_orders
WHERE project_id = 'test-project-001';

-- 2. 检查所有采购订单的状态（看看有哪些状态值）
SELECT DISTINCT status, COUNT(*)
FROM purchase_orders
GROUP BY status;

-- 3. 检查该项目的所有相关数据
SELECT 
  'RFQ' as type,
  rfq_number as number,
  id,
  project_id,
  status
FROM rfqs
WHERE project_id = 'test-project-001'

UNION ALL

SELECT 
  'PO' as type,
  po_number as number,
  id,
  project_id,
  status
FROM purchase_orders
WHERE project_id = 'test-project-001'

UNION ALL

SELECT 
  'Order' as type,
  order_number as number,
  id,
  project_id,
  status
FROM orders
WHERE project_id = 'test-project-001';
