-- ==========================================
-- 删除重复的采购订单
-- 用于清理同一 RFQ 生成的多个重复 PO
-- ==========================================

-- 查看要删除的订单
SELECT 
  po.id,
  po.po_number,
  po.supplier_name,
  po.rfq_id,
  r.rfq_number,
  po.grand_total,
  po.status,
  po.created_at
FROM purchase_orders po
LEFT JOIN rfqs r ON r.id = po.rfq_id
WHERE po.po_number IN ('PO-2025-00002', 'PO-2025-00001')
ORDER BY po.created_at DESC;

-- ==========================================
-- 确认无误后，执行删除操作
-- ==========================================

-- 步骤1: 删除采购订单明细
DELETE FROM purchase_order_items
WHERE purchase_order_id IN (
  SELECT id FROM purchase_orders
  WHERE po_number IN ('PO-2025-00002', 'PO-2025-00001')
);

-- 步骤2: 删除产品成本历史（如果有）
DELETE FROM product_cost_history
WHERE purchase_order_id IN (
  SELECT id FROM purchase_orders
  WHERE po_number IN ('PO-2025-00002', 'PO-2025-00001')
);

-- 步骤3: 删除采购订单
DELETE FROM purchase_orders
WHERE po_number IN ('PO-2025-00002', 'PO-2025-00001');

-- 验证删除结果
SELECT 
  COUNT(*) as remaining_count
FROM purchase_orders
WHERE po_number IN ('PO-2025-00002', 'PO-2025-00001');
-- 应该返回 0

-- ==========================================
-- 删除完成后的操作
-- ==========================================

-- 现在可以重新生成采购订单了
-- 1. 回到 RFQ 详情页
-- 2. 点击"报价对比"
-- 3. 点击"生成采购订单"
-- 4. 这次只会生成一个订单
