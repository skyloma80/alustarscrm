-- =====================================================
-- 为订单明细表添加报关所需字段
-- Migration: 79_add_customs_fields_to_order_items.sql
-- 创建时间: 2025-12-11
-- 描述: 添加 HS编码、英文名称、规格型号等报关必需字段
-- =====================================================

-- 1. 添加报关相关字段到 order_items 表
ALTER TABLE order_items
ADD COLUMN IF NOT EXISTS hs_code VARCHAR(20),                -- HS编码（海关编码）
ADD COLUMN IF NOT EXISTS product_name_en VARCHAR(500),       -- 产品英文名称
ADD COLUMN IF NOT EXISTS specifications TEXT,                -- 规格型号
ADD COLUMN IF NOT EXISTS sku VARCHAR(100),                   -- 产品SKU
ADD COLUMN IF NOT EXISTS part_number VARCHAR(100);           -- 零件号

-- 2. 添加注释
COMMENT ON COLUMN order_items.hs_code IS 'HS编码（海关商品编码），用于报关';
COMMENT ON COLUMN order_items.product_name_en IS '产品英文名称，用于报关单据';
COMMENT ON COLUMN order_items.specifications IS '产品规格型号，用于报关详细描述';
COMMENT ON COLUMN order_items.sku IS '产品SKU，用于追溯产品信息';
COMMENT ON COLUMN order_items.part_number IS '零件号，用于产品标识';

-- 3. 创建索引优化查询
CREATE INDEX IF NOT EXISTS idx_order_items_hs_code ON order_items(hs_code);
CREATE INDEX IF NOT EXISTS idx_order_items_sku ON order_items(sku);

-- 4. 从产品表回填数据（如果 product_id 存在）
UPDATE order_items oi
SET 
  hs_code = p.hs_code,
  sku = p.sku,
  part_number = p.part_number
FROM products p
WHERE oi.product_id = p.id
  AND oi.product_id IS NOT NULL
  AND (oi.hs_code IS NULL OR oi.sku IS NULL);

-- 5. 显示更新统计
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO updated_count
  FROM order_items
  WHERE hs_code IS NOT NULL OR sku IS NOT NULL;
  
  RAISE NOTICE '✅ order_items 表已添加报关字段';
  RAISE NOTICE '📊 已有 % 条记录包含报关信息', updated_count;
END $$;
