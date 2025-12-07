-- =====================================================
-- 迁移 55: 创建采购订单付款管理表
-- =====================================================
-- 功能：记录采购订单的付款信息（向供应商付款）
-- 创建时间：2025-12-07
-- =====================================================

-- 1. 创建采购订单付款记录表
-- =====================================================
CREATE TABLE IF NOT EXISTS purchase_order_payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  
  -- 付款信息
  payment_type TEXT NOT NULL CHECK (payment_type IN ('deposit', 'progress', 'final', 'full')),
  amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'CNY',
  payment_date DATE NOT NULL,
  payment_method TEXT, -- 付款方式：bank_transfer, cash, check, credit_card, paypal
  
  -- 银行信息
  bank_name TEXT,
  account_number TEXT,
  transaction_reference TEXT, -- 交易参考号/流水号
  
  -- 凭证
  receipt_file_id TEXT, -- 关联 files 表的付款凭证
  receipt_file_path TEXT, -- 付款凭证路径（冗余字段，便于快速访问）
  
  -- 审核
  verification_status TEXT NOT NULL DEFAULT 'pending' 
    CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  rejection_reason TEXT, -- 拒绝原因
  
  -- 备注
  notes TEXT,
  
  -- 时间戳
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 注释
COMMENT ON TABLE purchase_order_payments IS '采购订单付款记录 - 记录向供应商的付款';
COMMENT ON COLUMN purchase_order_payments.payment_type IS '付款类型：deposit=定金, progress=进度款, final=尾款, full=全款';
COMMENT ON COLUMN purchase_order_payments.verification_status IS '核实状态：pending=待核实, verified=已核实, rejected=已拒绝';
COMMENT ON COLUMN purchase_order_payments.payment_method IS '付款方式：bank_transfer=银行转账, cash=现金, check=支票, credit_card=信用卡, paypal=PayPal';

-- 索引
CREATE INDEX idx_po_payments_po_id ON purchase_order_payments(purchase_order_id);
CREATE INDEX idx_po_payments_payment_date ON purchase_order_payments(payment_date);
CREATE INDEX idx_po_payments_verification_status ON purchase_order_payments(verification_status);
CREATE INDEX idx_po_payments_created_at ON purchase_order_payments(created_at);


-- 2. 扩展 purchase_orders 表
-- =====================================================
-- 添加付款相关字段
ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(15, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS payment_terms TEXT,
ADD COLUMN IF NOT EXISTS payment_due_date DATE;

-- 注释
COMMENT ON COLUMN purchase_orders.paid_amount IS '已付款金额（由触发器自动更新，仅统计已核实的付款）';
COMMENT ON COLUMN purchase_orders.payment_terms IS '付款条款：如"30%定金，70%尾款"';
COMMENT ON COLUMN purchase_orders.payment_due_date IS '付款截止日期';


-- 3. 创建触发器：自动更新 updated_at
-- =====================================================
CREATE TRIGGER update_po_payments_updated_at
  BEFORE UPDATE ON purchase_order_payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 4. 创建触发器：自动更新采购订单的已付款金额
-- =====================================================
CREATE OR REPLACE FUNCTION update_purchase_order_paid_amount()
RETURNS TRIGGER AS $$
BEGIN
  -- 只统计已核实的付款
  UPDATE purchase_orders
  SET paid_amount = (
    SELECT COALESCE(SUM(amount), 0)
    FROM purchase_order_payments
    WHERE purchase_order_id = COALESCE(NEW.purchase_order_id, OLD.purchase_order_id)
      AND verification_status = 'verified'
  )
  WHERE id = COALESCE(NEW.purchase_order_id, OLD.purchase_order_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_po_paid_amount_on_payment
  AFTER INSERT OR UPDATE OR DELETE ON purchase_order_payments
  FOR EACH ROW EXECUTE FUNCTION update_purchase_order_paid_amount();


-- 5. RLS 策略（Row Level Security）
-- =====================================================
-- 启用 RLS
ALTER TABLE purchase_order_payments ENABLE ROW LEVEL SECURITY;

-- 创建策略：允许认证用户访问
CREATE POLICY "允许认证用户查看采购付款记录" ON purchase_order_payments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户创建采购付款记录" ON purchase_order_payments
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户更新采购付款记录" ON purchase_order_payments
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户删除采购付款记录" ON purchase_order_payments
  FOR DELETE USING (auth.role() = 'authenticated');


-- =====================================================
-- 迁移完成说明
-- =====================================================
-- 1. 创建了 purchase_order_payments 表用于记录向供应商的付款
-- 2. 扩展了 purchase_orders 表，添加了付款相关字段
-- 3. 创建了自动更新触发器：
--    - update_po_payments_updated_at: 更新 updated_at 字段
--    - update_po_paid_amount_on_payment: 自动计算已付款金额
-- 4. 创建了 RLS 策略保护数据安全
-- 
-- 付款类型说明：
-- - deposit: 定金（如30%）
-- - progress: 进度款（如发货前40%）
-- - final: 尾款（如验收后30%）
-- - full: 全款（一次性付清）
--
-- 审核状态说明：
-- - pending: 待核实（财务人员需要核实付款）
-- - verified: 已核实（确认付款成功）
-- - rejected: 已拒绝（付款有问题，需要重新处理）
-- =====================================================
