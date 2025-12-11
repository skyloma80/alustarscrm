-- =====================================================
-- 为报价单明细表添加报关所需字段
-- Migration: 80_add_customs_fields_to_quotation_items.sql
-- 创建时间: 2025-12-11
-- 描述: 添加 HS编码、英文名称、规格型号等报关必需字段
-- =====================================================

-- 1. 添加报关相关字段到 quotation_items 表
ALTER TABLE quotation_items
ADD COLUMN IF NOT EXISTS hs_code VARCHAR(20),                -- HS编码（海关编码）
ADD COLUMN IF NOT EXISTS product_name_en VARCHAR(500),       -- 产品英文名称
ADD COLUMN IF NOT EXISTS specifications TEXT;                -- 规格型号

-- 2. 添加注释
COMMENT ON COLUMN quotation_items.hs_code IS 'HS编码（海关商品编码），用于报关';
COMMENT ON COLUMN quotation_items.product_name_en IS '产品英文名称，用于报关单据';
COMMENT ON COLUMN quotation_items.specifications IS '产品规格型号，用于报关详细描述';

-- 3. 创建索引优化查询
CREATE INDEX IF NOT EXISTS idx_quotation_items_hs_code ON quotation_items(hs_code);

-- 4. 从产品表回填数据（如果 product_id 存在）
UPDATE quotation_items qi
SET 
  hs_code = p.hs_code
FROM products p
WHERE qi.product_id = p.id
  AND qi.product_id IS NOT NULL
  AND qi.hs_code IS NULL;

-- 5. 显示更新统计
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO updated_count
  FROM quotation_items
  WHERE hs_code IS NOT NULL;
  
  RAISE NOTICE '✅ quotation_items 表已添加报关字段';
  RAISE NOTICE '📊 已有 % 条记录包含 HS 编码', updated_count;
END $$;
