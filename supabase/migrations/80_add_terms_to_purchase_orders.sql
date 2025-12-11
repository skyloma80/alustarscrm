-- 为 purchase_orders 表添加 terms_and_conditions 字段

ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS terms_and_conditions TEXT;

-- 添加注释
COMMENT ON COLUMN purchase_orders.terms_and_conditions IS '采购订单的条款和条件';
