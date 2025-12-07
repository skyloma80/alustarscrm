-- =====================================================
-- 创建发票表（如果不存在）
-- 创建时间: 2025-12-07
-- 说明: 修复 invoices 表缺失的问题
-- =====================================================

-- 创建发票表
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  
  -- 发票类型
  invoice_type TEXT NOT NULL CHECK (invoice_type IN ('proforma', 'commercial')),
  
  -- 发票号
  invoice_number TEXT NOT NULL UNIQUE,
  
  -- 关联
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  shipment_id TEXT REFERENCES shipments(id) ON DELETE SET NULL,
  
  -- 基本信息
  invoice_date DATE NOT NULL,
  due_date DATE,
  
  -- 客户信息（快照）
  customer_info JSONB NOT NULL,
  
  -- 产品明细
  items JSONB NOT NULL,
  
  -- 金额
  subtotal DECIMAL(15,2) NOT NULL,
  tax_amount DECIMAL(15,2) DEFAULT 0,
  total_amount DECIMAL(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  
  -- 付款条款
  payment_terms TEXT,
  
  -- 贸易条款
  incoterm TEXT,
  delivery_terms TEXT,
  
  -- 状态
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'confirmed', 'cancelled')),
  
  -- 发票文件（PDF）
  file_path TEXT,
  
  -- 附加费用（迁移51添加）
  additional_charges JSONB,
  additional_amount DECIMAL(15,2) DEFAULT 0,
  document_path TEXT,
  document_url TEXT,
  
  -- 备注
  notes TEXT,
  
  -- 审计字段
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 添加注释
COMMENT ON TABLE invoices IS '发票表（形式发票和商业发票）';
COMMENT ON COLUMN invoices.invoice_type IS '发票类型：proforma=形式发票, commercial=商业发票';
COMMENT ON COLUMN invoices.shipment_id IS '商业发票关联发货批次，形式发票此字段为空';
COMMENT ON COLUMN invoices.additional_charges IS '附加费用明细 [{name, amount, currency, description}]';
COMMENT ON COLUMN invoices.additional_amount IS '附加费用总额';
COMMENT ON COLUMN invoices.document_path IS '文档存储路径（网盘）';
COMMENT ON COLUMN invoices.document_url IS '文档公开访问URL';

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_invoices_order_id ON invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_shipment_id ON invoices(shipment_id);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_type ON invoices(invoice_type);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_date ON invoices(invoice_date);

-- 启用 RLS
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- RLS 策略：用户可以查看和管理所有发票
CREATE POLICY "Enable all access for authenticated users" 
  ON invoices 
  FOR ALL 
  TO authenticated 
  USING (true) 
  WITH CHECK (true);
