-- =====================================================
-- 订单管理系统 - 贸易型订单（简化版）
-- 创建时间: 2024-12-04
-- 说明: 支持贸易型订单的完整流程管理
-- =====================================================

-- 1. 扩展 orders 表
-- =====================================================
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS business_model TEXT DEFAULT 'trading' CHECK (business_model IN ('trading'));

COMMENT ON COLUMN orders.business_model IS '业务模式：trading=贸易型（从供应商采购成品）';

-- 订单状态约束（贸易型订单的6个状态）
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders 
ADD CONSTRAINT orders_status_check 
CHECK (status IN ('draft', 'confirmed', 'procurement', 'ready_to_ship', 'shipped', 'delivered', 'completed'));

COMMENT ON COLUMN orders.status IS '订单状态：draft=草稿, confirmed=已确认, procurement=采购中, ready_to_ship=待发货, shipped=已发货, delivered=已交付, completed=已完成';


-- 2. 创建收付款记录表
-- =====================================================
CREATE TABLE IF NOT EXISTS order_payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  
  -- 收款信息
  payment_type TEXT NOT NULL CHECK (payment_type IN ('deposit', 'progress', 'final', 'full')),
  amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_date DATE NOT NULL,
  
  -- 付款方式
  payment_method TEXT CHECK (payment_method IN ('T/T', 'L/C', 'PayPal', 'Western Union', 'Cash', 'Other')),
  bank_reference TEXT, -- 银行流水号
  receiving_bank TEXT, -- 收款银行
  
  -- 收款凭证（关联到 files 表）
  receipt_files JSONB, -- [{file_id, file_name, file_path}]
  
  -- 审核状态
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  
  -- 备注
  notes TEXT,
  
  -- 审计字段
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE order_payments IS '订单收付款记录';
COMMENT ON COLUMN order_payments.payment_type IS '收款类型：deposit=定金, progress=进度款, final=尾款, full=全款';
COMMENT ON COLUMN order_payments.verification_status IS '核实状态：pending=待核实, verified=已核实, rejected=已拒绝';

-- 索引
CREATE INDEX idx_order_payments_order_id ON order_payments(order_id);
CREATE INDEX idx_order_payments_payment_date ON order_payments(payment_date);
CREATE INDEX idx_order_payments_verification_status ON order_payments(verification_status);


-- 3. 创建发货批次表
-- =====================================================
CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  
  -- 批次信息
  shipment_number TEXT NOT NULL UNIQUE, -- SHP-YYYY-XXXXX-N
  batch_number INTEGER NOT NULL, -- 第几批次（1, 2, 3...）
  
  -- 发货产品明细（从订单产品中选择）
  items JSONB NOT NULL, -- [{product_id, product_name, quantity, unit}]
  
  -- 发货信息
  shipment_date DATE,
  estimated_delivery_date DATE,
  actual_delivery_date DATE,
  
  -- 运输方式
  transport_mode TEXT CHECK (transport_mode IN ('sea', 'air', 'land', 'express')),
  
  -- 海运信息
  carrier TEXT, -- 船公司/航空公司
  vessel_name TEXT, -- 船名
  voyage_number TEXT, -- 航次
  container_number TEXT, -- 集装箱号
  container_type TEXT, -- 20GP/40GP/40HQ
  seal_number TEXT, -- 铅封号
  
  -- 空运信息
  flight_number TEXT, -- 航班号
  awb_number TEXT, -- 空运单号
  
  -- 港口/机场
  port_of_loading TEXT, -- 起运港/机场
  port_of_discharge TEXT, -- 目的港/机场
  
  -- 提单信息
  bl_number TEXT, -- 提单号/运单号
  bl_type TEXT, -- 提单类型：original/telex/seaway
  bl_date DATE, -- 提单日期
  
  -- 货代信息
  freight_forwarder TEXT, -- 货代公司
  booking_number TEXT, -- 订舱号
  
  -- 装运日期
  etd DATE, -- 预计离港日期
  atd DATE, -- 实际离港日期
  eta DATE, -- 预计到港日期
  ata DATE, -- 实际到港日期
  
  -- 批次状态
  status TEXT NOT NULL DEFAULT 'preparing' CHECK (status IN ('preparing', 'customs_clearing', 'loaded', 'in_transit', 'arrived', 'delivered')),
  
  -- 物流追踪链接
  tracking_url TEXT,
  
  -- 装柜照片（文件路径数组）
  loading_photos JSONB, -- [{file_id, file_name, file_path, photo_type}]
  
  -- 备注
  notes TEXT,
  
  -- 审计字段
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE shipments IS '发货批次表';
COMMENT ON COLUMN shipments.batch_number IS '批次序号（同一订单的第几批）';
COMMENT ON COLUMN shipments.status IS '批次状态：preparing=准备中, customs_clearing=报关中, loaded=已装运, in_transit=运输中, arrived=已到港, delivered=已交付';

-- 索引
CREATE INDEX idx_shipments_order_id ON shipments(order_id);
CREATE INDEX idx_shipments_shipment_number ON shipments(shipment_number);
CREATE INDEX idx_shipments_status ON shipments(status);
CREATE INDEX idx_shipments_shipment_date ON shipments(shipment_date);

-- 唯一约束：同一订单的批次号不能重复
CREATE UNIQUE INDEX idx_shipments_order_batch ON shipments(order_id, batch_number);


-- 4. 创建报关记录表
-- =====================================================
CREATE TABLE IF NOT EXISTS customs_clearance (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  shipment_id TEXT NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  
  -- 报关信息
  customs_declaration_number TEXT, -- 报关单号
  customs_date DATE, -- 报关日期
  customs_office TEXT, -- 报关海关（如：深圳海关）
  customs_broker TEXT, -- 报关行名称
  
  -- 商业发票号（关联到本批次的CI）
  commercial_invoice_number TEXT,
  
  -- 报关状态
  status TEXT NOT NULL DEFAULT 'preparing' CHECK (status IN ('preparing', 'submitted', 'under_review', 'inspection', 'cleared', 'rejected')),
  
  -- 报关流程时间线
  submitted_at TIMESTAMPTZ, -- 申报时间
  cleared_at TIMESTAMPTZ, -- 放行时间
  
  -- 报关文档（关联到 files 表）
  documents JSONB, -- [{file_id, file_name, file_path, doc_type}]
  -- doc_type: commercial_invoice, packing_list, customs_declaration, certificate_of_origin, etc.
  
  -- 备注
  notes TEXT,
  
  -- 审计字段
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE customs_clearance IS '报关记录表';
COMMENT ON COLUMN customs_clearance.status IS '报关状态：preparing=准备中, submitted=已申报, under_review=审核中, inspection=查验中, cleared=已放行, rejected=被退单';

-- 索引
CREATE INDEX idx_customs_clearance_shipment_id ON customs_clearance(shipment_id);
CREATE INDEX idx_customs_clearance_status ON customs_clearance(status);
CREATE INDEX idx_customs_clearance_customs_date ON customs_clearance(customs_date);

-- 唯一约束：一个批次只能有一条报关记录
CREATE UNIQUE INDEX idx_customs_clearance_shipment ON customs_clearance(shipment_id);


-- 5. 创建发票表
-- =====================================================
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  
  -- 发票类型
  invoice_type TEXT NOT NULL CHECK (invoice_type IN ('proforma', 'commercial')),
  
  -- 发票号
  invoice_number TEXT NOT NULL UNIQUE,
  
  -- 关联
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  shipment_id TEXT REFERENCES shipments(id) ON DELETE SET NULL, -- 商业发票关联批次
  
  -- 基本信息
  invoice_date DATE NOT NULL,
  due_date DATE,
  
  -- 客户信息（快照）
  customer_info JSONB NOT NULL, -- {name, address, contact, etc.}
  
  -- 产品明细
  items JSONB NOT NULL, -- [{product_id, name, hs_code, quantity, unit_price, total, origin}]
  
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
  
  -- 备注
  notes TEXT,
  
  -- 审计字段
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE invoices IS '发票表（形式发票和商业发票）';
COMMENT ON COLUMN invoices.invoice_type IS '发票类型：proforma=形式发票, commercial=商业发票';
COMMENT ON COLUMN invoices.shipment_id IS '商业发票关联发货批次，形式发票此字段为空';

-- 索引
CREATE INDEX idx_invoices_order_id ON invoices(order_id);
CREATE INDEX idx_invoices_shipment_id ON invoices(shipment_id);
CREATE INDEX idx_invoices_invoice_type ON invoices(invoice_type);
CREATE INDEX idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX idx_invoices_invoice_date ON invoices(invoice_date);


-- 6. 创建文档要求配置表
-- =====================================================
CREATE TABLE IF NOT EXISTS order_document_requirements (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  
  -- 订单状态
  order_status TEXT NOT NULL CHECK (order_status IN ('confirmed', 'procurement', 'ready_to_ship', 'shipped', 'delivered', 'completed')),
  
  -- 文档类型
  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,
  
  -- 是否必需
  is_required BOOLEAN NOT NULL DEFAULT false,
  
  -- 排序
  sort_order INTEGER DEFAULT 0,
  
  -- 说明
  description TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE order_document_requirements IS '订单文档要求配置表';

-- 唯一约束
CREATE UNIQUE INDEX idx_order_doc_req_unique ON order_document_requirements(order_status, document_type);

-- 插入贸易型订单的文档配置
INSERT INTO order_document_requirements (order_status, document_type, document_name, is_required, sort_order, description) VALUES
-- 已确认阶段
('confirmed', 'proforma_invoice', '形式发票（PI）', true, 1, '客户申请信用证、外汇审批用'),
('confirmed', 'customer_po', '客户采购订单', true, 2, '客户正式采购订单'),
('confirmed', 'deposit_receipt', '预付款凭证', true, 3, '定金收款凭证'),
('confirmed', 'sales_contract', '销售合同', false, 4, '与客户签订的合同'),
('confirmed', 'customer_email', '客户确认邮件', false, 5, '客户确认订单的邮件'),

-- 采购中阶段
('procurement', 'supplier_purchase_order', '供应商采购订单', true, 1, '向供应商下达的采购订单'),
('procurement', 'supplier_contract', '供应商合同', false, 2, '与供应商签订的合同'),
('procurement', 'payment_voucher', '付款凭证', false, 3, '支付给供应商的款项凭证'),

-- 待发货阶段
('ready_to_ship', 'inspection_report', '第三方验货报告', true, 1, '第三方验货机构出具的报告'),
('ready_to_ship', 'quality_report', '供应商质检报告', false, 2, '供应商提供的质检报告'),
('ready_to_ship', 'product_photos', '成品照片', false, 3, '验货合格的产品照片'),

-- 已发货阶段（这些文档在发货批次中管理）
('shipped', 'commercial_invoice', '商业发票（CI）', true, 1, '报关和收汇用'),
('shipped', 'packing_list', '装箱单', true, 2, '详细的包装清单'),
('shipped', 'bill_of_lading', '提单（B/L或AWB）', true, 3, '运输单据'),
('shipped', 'customs_declaration', '报关单', true, 4, '海关报关文件'),
('shipped', 'certificate_of_origin', '原产地证', false, 5, 'CO、FTA等原产地证明'),
('shipped', 'insurance_policy', '保险单', false, 6, 'CIF条款需要'),
('shipped', 'fumigation_certificate', '熏蒸证书', false, 7, '木质包装需要'),
('shipped', 'quality_certificate', '质检证书', false, 8, '特定产品需要'),

-- 已交付阶段
('delivered', 'proof_of_delivery', '客户签收单（POD）', true, 1, '客户签收确认'),
('delivered', 'delivery_photos', '到货照片', false, 2, '货物到达现场照片'),
('delivered', 'customer_acceptance', '客户验收报告', false, 3, '客户验收确认'),
('delivered', 'final_payment_receipt', '尾款凭证', false, 4, '尾款收款凭证'),

-- 已完成阶段
('completed', 'full_payment_receipt', '全款收齐凭证', true, 1, '确认全部款项已收齐')
ON CONFLICT DO NOTHING;


-- 7. 扩展 purchase_orders 表
-- =====================================================
ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS purpose TEXT DEFAULT 'finished_goods' CHECK (purpose IN ('finished_goods'));

COMMENT ON COLUMN purchase_orders.purpose IS '采购用途：finished_goods=成品采购（贸易型订单）';


-- 8. 创建触发器：自动更新 updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为所有表添加 updated_at 触发器
DROP TRIGGER IF EXISTS update_order_payments_updated_at ON order_payments;
CREATE TRIGGER update_order_payments_updated_at
  BEFORE UPDATE ON order_payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_shipments_updated_at ON shipments;
CREATE TRIGGER update_shipments_updated_at
  BEFORE UPDATE ON shipments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_customs_clearance_updated_at ON customs_clearance;
CREATE TRIGGER update_customs_clearance_updated_at
  BEFORE UPDATE ON customs_clearance
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 9. 创建触发器：自动更新订单已收款金额
-- =====================================================
CREATE OR REPLACE FUNCTION update_order_paid_amount()
RETURNS TRIGGER AS $$
BEGIN
  -- 只计算已核实的收款
  UPDATE orders
  SET paid_amount = (
    SELECT COALESCE(SUM(amount), 0)
    FROM order_payments
    WHERE order_id = COALESCE(NEW.order_id, OLD.order_id)
      AND verification_status = 'verified'
  )
  WHERE id = COALESCE(NEW.order_id, OLD.order_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_order_paid_amount_on_payment ON order_payments;
CREATE TRIGGER update_order_paid_amount_on_payment
  AFTER INSERT OR UPDATE OR DELETE ON order_payments
  FOR EACH ROW EXECUTE FUNCTION update_order_paid_amount();


-- 10. RLS 策略（Row Level Security）
-- =====================================================
-- 启用 RLS
ALTER TABLE order_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE customs_clearance ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_document_requirements ENABLE ROW LEVEL SECURITY;

-- 创建策略：允许认证用户访问
CREATE POLICY "允许认证用户查看收付款记录" ON order_payments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户创建收付款记录" ON order_payments
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户更新收付款记录" ON order_payments
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户删除收付款记录" ON order_payments
  FOR DELETE USING (auth.role() = 'authenticated');

-- 发货批次策略
CREATE POLICY "允许认证用户查看发货批次" ON shipments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户创建发货批次" ON shipments
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户更新发货批次" ON shipments
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户删除发货批次" ON shipments
  FOR DELETE USING (auth.role() = 'authenticated');

-- 报关记录策略
CREATE POLICY "允许认证用户查看报关记录" ON customs_clearance
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户创建报关记录" ON customs_clearance
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户更新报关记录" ON customs_clearance
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户删除报关记录" ON customs_clearance
  FOR DELETE USING (auth.role() = 'authenticated');

-- 发票策略
CREATE POLICY "允许认证用户查看发票" ON invoices
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户创建发票" ON invoices
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户更新发票" ON invoices
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户删除发票" ON invoices
  FOR DELETE USING (auth.role() = 'authenticated');

-- 文档要求配置（只读）
CREATE POLICY "允许认证用户查看文档要求配置" ON order_document_requirements
  FOR SELECT USING (auth.role() = 'authenticated');


-- =====================================================
-- 迁移完成
-- =====================================================
-- 说明：
-- 1. 创建了 5 个核心表：order_payments, shipments, customs_clearance, invoices, order_document_requirements
-- 2. 扩展了 orders 和 purchase_orders 表
-- 3. 插入了贸易型订单的文档要求配置
-- 4. 创建了必要的触发器和 RLS 策略
-- 5. 所有表都有完整的索引和约束
