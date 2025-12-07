-- 为 purchase_orders 表添加 currency 字段

ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'CNY';

-- 添加注释
COMMENT ON COLUMN purchase_orders.currency IS '采购订单货币（CNY, USD, EUR等）';

-- 更新索引（如果需要按货币查询）
CREATE INDEX IF NOT EXISTS idx_purchase_orders_currency ON purchase_orders(currency);
