-- =====================================================
-- 报关管理系统
-- Migration: 78_customs_management.sql
-- 创建时间: 2025-12-11
-- 描述: 创建报关记录、报关明细、报关费用等相关表
-- =====================================================

-- 1. 报关记录表
CREATE TABLE IF NOT EXISTS customs_declarations (
  -- 基本信息
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,  -- 改为 TEXT 匹配 orders.id
  declaration_number VARCHAR(50) UNIQUE,  -- 报关单号
  status VARCHAR(20) DEFAULT 'draft',     -- draft/submitted/under_review/inspection/approved/released
  
  -- 报关信息
  declaration_date TIMESTAMPTZ,           -- 申报日期
  customs_office VARCHAR(100),            -- 报关关区（如：上海海关）
  port_of_exit VARCHAR(100),              -- 出境口岸（如：上海港）
  transportation_mode VARCHAR(20),        -- 运输方式：sea/air/land/express
  
  -- 货物信息
  total_packages INTEGER,                 -- 总件数
  gross_weight DECIMAL(12,3),            -- 毛重（KG）
  net_weight DECIMAL(12,3),              -- 净重（KG）
  
  -- 贸易信息
  trade_terms VARCHAR(10),               -- 贸易术语：FOB/CIF/CFR等
  total_value DECIMAL(15,2),             -- 申报总值
  currency VARCHAR(3) DEFAULT 'USD',     -- 币种
  
  -- 查验信息
  inspection_required BOOLEAN DEFAULT false,  -- 是否需要查验
  inspection_date TIMESTAMPTZ,                -- 查验日期
  inspection_result TEXT,                     -- 查验结果
  
  -- 放行信息
  release_date TIMESTAMPTZ,              -- 放行日期
  release_officer VARCHAR(100),          -- 放行关员
  
  -- 代理信息
  customs_broker VARCHAR(200),           -- 报关行名称
  broker_contact VARCHAR(100),           -- 报关员联系方式
  
  -- 备注
  notes TEXT,
  
  -- 时间戳
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- 2. 报关单明细表
CREATE TABLE IF NOT EXISTS customs_declaration_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  declaration_id UUID NOT NULL REFERENCES customs_declarations(id) ON DELETE CASCADE,
  order_item_id TEXT REFERENCES order_items(id),  -- 改为 TEXT 匹配 order_items.id
  
  -- 商品信息
  hs_code VARCHAR(20) NOT NULL,          -- HS编码（10位）
  product_name VARCHAR(500),             -- 商品名称（中文）
  product_name_en VARCHAR(500),          -- 商品名称（英文）
  specification TEXT,                    -- 规格型号
  
  -- 数量信息
  quantity DECIMAL(12,3),
  unit VARCHAR(20),                      -- 计量单位
  legal_unit VARCHAR(20),                -- 法定单位（第二单位）
  legal_quantity DECIMAL(12,3),          -- 法定数量
  
  -- 价格信息
  unit_price DECIMAL(12,4),
  total_price DECIMAL(15,2),
  
  -- 监管信息
  supervision_condition VARCHAR(100),    -- 监管条件（如：A/B/L）
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 报关费用表
CREATE TABLE IF NOT EXISTS customs_fees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  declaration_id UUID NOT NULL REFERENCES customs_declarations(id) ON DELETE CASCADE,
  
  fee_type VARCHAR(50) NOT NULL,         -- 费用类型
  amount DECIMAL(12,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'CNY',
  paid_date TIMESTAMPTZ,
  payment_voucher_url TEXT,              -- 付款凭证URL
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_customs_order ON customs_declarations(order_id);
CREATE INDEX IF NOT EXISTS idx_customs_number ON customs_declarations(declaration_number);
CREATE INDEX IF NOT EXISTS idx_customs_status ON customs_declarations(status);
CREATE INDEX IF NOT EXISTS idx_customs_items_declaration ON customs_declaration_items(declaration_id);
CREATE INDEX IF NOT EXISTS idx_customs_fees_declaration ON customs_fees(declaration_id);

-- 创建更新时间触发器函数（如果不存在）
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为报关表添加更新时间触发器
CREATE TRIGGER update_customs_declarations_updated_at
    BEFORE UPDATE ON customs_declarations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customs_declaration_items_updated_at
    BEFORE UPDATE ON customs_declaration_items
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customs_fees_updated_at
    BEFORE UPDATE ON customs_fees
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 添加注释
COMMENT ON TABLE customs_declarations IS '报关记录表';
COMMENT ON TABLE customs_declaration_items IS '报关单明细表';
COMMENT ON TABLE customs_fees IS '报关费用表';

COMMENT ON COLUMN customs_declarations.status IS '状态：draft-草稿, submitted-已申报, under_review-审核中, inspection-查验中, approved-审批通过, released-已放行';
COMMENT ON COLUMN customs_declarations.transportation_mode IS '运输方式：sea-海运, air-空运, land-陆运, express-快递';
COMMENT ON COLUMN customs_fees.fee_type IS '费用类型：customs_duty-关税, inspection_fee-查验费, broker_service-报关代理费, document_fee-单证费, storage_fee-仓储费';

-- 启用RLS（行级安全）
ALTER TABLE customs_declarations ENABLE ROW LEVEL SECURITY;
ALTER TABLE customs_declaration_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE customs_fees ENABLE ROW LEVEL SECURITY;

-- 创建RLS策略
CREATE POLICY "Users can view customs declarations" ON customs_declarations
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can insert customs declarations" ON customs_declarations
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update customs declarations" ON customs_declarations
    FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete customs declarations" ON customs_declarations
    FOR DELETE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view customs items" ON customs_declaration_items
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can manage customs items" ON customs_declaration_items
    FOR ALL USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view customs fees" ON customs_fees
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can manage customs fees" ON customs_fees
    FOR ALL USING (auth.uid() IS NOT NULL);
