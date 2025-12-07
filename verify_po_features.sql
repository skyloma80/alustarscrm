-- 🔍 验证采购订单功能的数据完整性

-- 1. 检查采购订单数量
SELECT 
  '采购订单总数' as 检查项,
  COUNT(*) as 数量
FROM purchase_orders;

-- 2. 检查关联销售订单的采购订单
SELECT 
  '关联了销售订单的采购订单' as 检查项,
  COUNT(*) as 数量
FROM purchase_orders
WHERE sales_order_id IS NOT NULL;

-- 3. 查看最近的采购订单（含关联信息）
SELECT 
  po.po_number as 采购订单号,
  s.name as 供应商,
  o.order_number as 关联销售订单,
  po.status as 状态,
  po.grand_total as 金额,
  po.created_at as 创建时间
FROM purchase_orders po
LEFT JOIN suppliers s ON po.supplier_id = s.id
LEFT JOIN orders o ON po.sales_order_id = o.id
ORDER BY po.created_at DESC
LIMIT 10;

-- 4. 检查有采购订单但未关联的情况
SELECT 
  o.order_number as 销售订单号,
  COUNT(po.id) as 可关联采购订单数
FROM orders o
LEFT JOIN purchase_orders po ON po.project_id = o.project_id AND po.sales_order_id IS NULL
WHERE o.status IN ('confirmed', 'procurement', 'ready_to_ship')
GROUP BY o.id, o.order_number
HAVING COUNT(po.id) > 0;

-- 5. 检查采购订单明细完整性
SELECT 
  po.po_number as 采购订单号,
  COUNT(poi.id) as 产品数量,
  SUM(poi.total) as 明细总额,
  po.grand_total as 订单总额,
  CASE 
    WHEN ABS(SUM(poi.total) - po.grand_total) < 0.01 THEN '✅ 金额一致'
    ELSE '⚠️ 金额不一致'
  END as 检查结果
FROM purchase_orders po
LEFT JOIN purchase_order_items poi ON po.id = poi.purchase_order_id
GROUP BY po.id, po.po_number, po.grand_total
ORDER BY po.created_at DESC
LIMIT 5;

-- 6. 检查供应商联系信息完整性（发送邮件需要）
SELECT 
  s.name as 供应商名称,
  s.email as 邮箱,
  s.phone as 电话,
  COUNT(po.id) as 采购订单数,
  CASE 
    WHEN s.email IS NOT NULL AND s.email != '' THEN '✅ 可发送邮件'
    ELSE '⚠️ 缺少邮箱'
  END as 邮件功能
FROM suppliers s
LEFT JOIN purchase_orders po ON s.id = po.supplier_id
GROUP BY s.id, s.name, s.email, s.phone
HAVING COUNT(po.id) > 0
ORDER BY COUNT(po.id) DESC;

-- 7. 检查各状态的采购订单分布
SELECT 
  status as 状态,
  COUNT(*) as 数量,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as 百分比
FROM purchase_orders
GROUP BY status
ORDER BY COUNT(*) DESC;

-- 8. 检查可能的数据问题
SELECT 
  '问题检查' as 类型,
  '采购订单缺少明细' as 问题,
  COUNT(*) as 数量
FROM purchase_orders po
WHERE NOT EXISTS (
  SELECT 1 FROM purchase_order_items poi 
  WHERE poi.purchase_order_id = po.id
)

UNION ALL

SELECT 
  '问题检查' as 类型,
  '采购订单缺少供应商' as 问题,
  COUNT(*) as 数量
FROM purchase_orders po
WHERE supplier_id IS NULL OR supplier_id = ''

UNION ALL

SELECT 
  '问题检查' as 类型,
  '采购订单缺少项目' as 问题,
  COUNT(*) as 数量
FROM purchase_orders po
WHERE project_id IS NULL OR project_id = '';
