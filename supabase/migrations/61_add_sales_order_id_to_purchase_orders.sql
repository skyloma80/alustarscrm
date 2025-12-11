-- 为 purchase_orders 表添加 sales_order_id 字段，用于关联销售订单

-- 添加字段
ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS sales_order_id TEXT;

-- 添加外键约束（支持幂等性）
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'fk_purchase_orders_sales_order'
  ) THEN
    ALTER TABLE purchase_orders
    ADD CONSTRAINT fk_purchase_orders_sales_order
    FOREIGN KEY (sales_order_id) 
    REFERENCES orders(id) 
    ON DELETE SET NULL;
  END IF;
END $$;

-- 添加索引以优化查询性能
CREATE INDEX IF NOT EXISTS idx_purchase_orders_sales_order_id 
ON purchase_orders(sales_order_id);

-- 添加注释
COMMENT ON COLUMN purchase_orders.sales_order_id IS '关联的销售订单ID，用于追踪采购订单对应的客户订单';

-- 迁移说明
-- 此字段用于建立采购订单和销售订单之间的显式关联关系
-- 虽然两者已通过 project_id 隐式关联，但显式关联可以：
-- 1. 更精确地追踪哪些采购订单是为了特定销售订单
-- 2. 支持一个销售订单关联多个采购订单
-- 3. 在订单详情页的"采购管理"Tab中显示已关联的采购订单
