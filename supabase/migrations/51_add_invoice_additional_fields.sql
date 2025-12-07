-- =====================================================
-- 添加发票表的附加费用字段
-- 创建时间: 2024-12-04
-- 说明: 支持记录贸易条款相关的附加费用
-- =====================================================

-- 添加附加费用相关字段
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS additional_charges JSONB,
ADD COLUMN IF NOT EXISTS additional_amount DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS document_path TEXT,
ADD COLUMN IF NOT EXISTS document_url TEXT;

-- 添加注释
COMMENT ON COLUMN invoices.additional_charges IS '附加费用明细 [{name, amount, currency, description}]';
COMMENT ON COLUMN invoices.additional_amount IS '附加费用总额';
COMMENT ON COLUMN invoices.document_path IS '文档存储路径（网盘）';
COMMENT ON COLUMN invoices.document_url IS '文档公开访问URL';
