-- 为采购订单明细表添加 part_number 字段
-- 用于存储产品的 Part Number，便于识别和管理

-- 添加 part_number 字段到 purchase_order_items 表
ALTER TABLE purchase_order_items
ADD COLUMN IF NOT EXISTS part_number TEXT;

-- 添加字段注释
COMMENT ON COLUMN purchase_order_items.part_number IS '产品型号/Part Number';

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_part_number 
ON purchase_order_items(part_number) 
WHERE part_number IS NOT NULL;
