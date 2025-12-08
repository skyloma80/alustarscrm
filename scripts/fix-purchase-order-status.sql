-- ==========================================
-- 修复采购订单状态值
-- 将大写转为小写，移除不支持的状态
-- ==========================================

-- 查看当前状态分布
SELECT status, COUNT(*) as count
FROM purchase_orders
GROUP BY status
ORDER BY count DESC;

-- 1. 将大写状态转为小写
UPDATE purchase_orders 
SET status = LOWER(status)
WHERE status IN ('Draft', 'Sent', 'Confirmed', 'Received', 'Cancelled');

-- 2. 处理不支持的状态（映射到最接近的状态）
UPDATE purchase_orders 
SET status = 'confirmed' 
WHERE status IN ('Processing', 'processing');

UPDATE purchase_orders 
SET status = 'confirmed' 
WHERE status IN ('Shipped', 'shipped');

UPDATE purchase_orders 
SET status = 'received' 
WHERE status IN ('Delivered', 'delivered');

UPDATE purchase_orders 
SET status = 'received' 
WHERE status IN ('Completed', 'completed');

-- 查看修复后的状态分布
SELECT status, COUNT(*) as count
FROM purchase_orders
GROUP BY status
ORDER BY count DESC;

-- 验证：确保所有状态都符合约束
SELECT *
FROM purchase_orders
WHERE status NOT IN ('draft', 'sent', 'confirmed', 'received', 'cancelled');

-- 如果上面查询返回任何行，说明还有不符合约束的状态值
-- 手动检查并修复
