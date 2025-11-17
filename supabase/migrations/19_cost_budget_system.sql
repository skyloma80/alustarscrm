-- =====================================================
-- 费用预算管理系统 (Cost Budget Management System)
-- =====================================================
-- 用途：管理外贸出口的各项费用预算、询价和历史数据
-- 功能：费用分类、费用预算、AI智能分析、询价管理

-- 1. 费用分类表 (Cost Categories)
-- =====================================================
CREATE TABLE IF NOT EXISTS cost_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL, -- 分类代码，如 'PRODUCTION', 'DOMESTIC_LOGISTICS'
    name VARCHAR(200) NOT NULL, -- 分类名称
    name_cn VARCHAR(200), -- 中文名称
    description TEXT, -- 描述
    parent_id UUID REFERENCES cost_categories(id), -- 父分类（支持多级分类）
    display_order INTEGER DEFAULT 0, -- 显示顺序
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 费用项目表 (Cost Items)
-- =====================================================
CREATE TABLE IF NOT EXISTS cost_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES cost_categories(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL, -- 项目代码，如 'THC', 'BAF'
    name VARCHAR(200) NOT NULL, -- 项目名称
    name_cn VARCHAR(200), -- 中文名称
    description TEXT, -- 描述
    unit VARCHAR(50), -- 计费单位，如 '元/柜', '$/kg', '%'
    calculation_method VARCHAR(50), -- 计算方式：'FIXED'固定, 'PERCENTAGE'百分比, 'WEIGHT'按重量, 'VOLUME'按体积, 'CONTAINER'按柜
    default_value DECIMAL(15, 4), -- 默认值
    currency VARCHAR(10) DEFAULT 'CNY', -- 币种
    incoterm_applicable TEXT[], -- 适用的贸易条款，如 ['FOB', 'CIF']
    requires_inquiry BOOLEAN DEFAULT false, -- 是否需要询价
    is_mandatory BOOLEAN DEFAULT false, -- 是否必填
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    metadata JSONB, -- 额外配置，如计算公式、适用条件等
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(category_id, code)
);

-- 3. 费用预算表 (Cost Budgets)
-- =====================================================
CREATE TABLE IF NOT EXISTS cost_budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL, -- 关联项目ID
    version INTEGER DEFAULT 1, -- 版本号（支持多版本）
    status VARCHAR(50) DEFAULT 'DRAFT', -- 状态：DRAFT, SUBMITTED, APPROVED, REJECTED
    
    -- 基础信息
    incoterm VARCHAR(20), -- 贸易条款
    port_of_loading VARCHAR(200), -- 装运港
    port_of_discharge VARCHAR(200), -- 目的港
    shipping_method VARCHAR(50), -- 运输方式：SEA, AIR, RAILWAY, TRUCK
    container_type VARCHAR(50), -- 集装箱类型：20GP, 40GP, 40HQ
    
    -- 货物信息
    total_weight DECIMAL(15, 4), -- 总重量 (kg)
    total_volume DECIMAL(15, 4), -- 总体积 (m³)
    total_value DECIMAL(18, 4), -- 货值
    currency VARCHAR(10) DEFAULT 'USD',
    
    -- 费用汇总
    total_cost DECIMAL(18, 4) DEFAULT 0, -- 总费用
    total_cost_cny DECIMAL(18, 4) DEFAULT 0, -- 总费用（人民币）
    exchange_rate DECIMAL(10, 6) DEFAULT 1, -- 汇率
    
    -- AI分析
    ai_analysis_status VARCHAR(50) DEFAULT 'PENDING', -- AI分析状态
    ai_analysis_result JSONB, -- AI分析结果
    ai_suggestions TEXT, -- AI建议
    
    -- 审批信息
    submitted_by UUID REFERENCES auth.users(id),
    submitted_at TIMESTAMPTZ,
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 费用预算明细表 (Cost Budget Items)
-- =====================================================
CREATE TABLE IF NOT EXISTS cost_budget_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    budget_id UUID REFERENCES cost_budgets(id) ON DELETE CASCADE,
    cost_item_id UUID REFERENCES cost_items(id),
    
    -- 费用信息
    item_name VARCHAR(200) NOT NULL,
    item_code VARCHAR(50),
    category VARCHAR(100), -- 费用分类
    
    -- 计量信息
    quantity DECIMAL(15, 4) DEFAULT 1, -- 数量
    unit VARCHAR(50), -- 单位
    unit_price DECIMAL(15, 4), -- 单价
    currency VARCHAR(10) DEFAULT 'CNY',
    
    -- 金额
    amount DECIMAL(18, 4), -- 金额
    amount_cny DECIMAL(18, 4), -- 金额（人民币）
    exchange_rate DECIMAL(10, 6) DEFAULT 1,
    
    -- 来源信息
    source VARCHAR(50) DEFAULT 'MANUAL', -- 来源：MANUAL手动, AI_ESTIMATE AI估算, HISTORICAL历史, INQUIRY询价
    inquiry_id UUID, -- 询价记录ID
    historical_reference_id UUID, -- 历史参考ID
    confidence_score DECIMAL(5, 4), -- AI估算的置信度 (0-1)
    
    -- 状态
    status VARCHAR(50) DEFAULT 'ESTIMATED', -- 状态：ESTIMATED估算, INQUIRED已询价, CONFIRMED确认
    is_actual BOOLEAN DEFAULT false, -- 是否实际发生
    
    notes TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 费用询价记录表 (Cost Inquiry Records)
-- =====================================================
CREATE TABLE IF NOT EXISTS cost_inquiry_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    budget_item_id UUID REFERENCES cost_budget_items(id) ON DELETE CASCADE,
    
    -- 询价信息
    inquiry_type VARCHAR(50) NOT NULL, -- 询价类型：EMAIL, WECHAT, PHONE, PLATFORM
    supplier_type VARCHAR(100), -- 供应商类型：LOGISTICS物流, INSURANCE保险, CUSTOMS报关, INSPECTION检验
    supplier_id UUID, -- 供应商ID（如果有）
    supplier_name VARCHAR(200),
    contact_person VARCHAR(100),
    contact_method VARCHAR(200), -- 联系方式（邮箱、微信号、电话等）
    
    -- 询价内容
    inquiry_content TEXT, -- 询价内容
    inquiry_details JSONB, -- 询价详情（结构化数据）
    
    -- 响应信息
    response_received BOOLEAN DEFAULT false,
    response_date TIMESTAMPTZ,
    quoted_price DECIMAL(15, 4), -- 报价
    quoted_currency VARCHAR(10),
    validity_period INTEGER, -- 有效期（天）
    payment_terms TEXT, -- 付款条件
    response_details JSONB,
    
    -- 附件和消息记录
    attachments TEXT[], -- 附件URL列表
    message_thread_id VARCHAR(200), -- 消息线程ID（用于跟踪对话）
    
    status VARCHAR(50) DEFAULT 'PENDING', -- 状态：PENDING待回复, RECEIVED已收到, ACCEPTED已接受, REJECTED已拒绝
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. 历史费用数据表 (Historical Cost Data)
-- =====================================================
CREATE TABLE IF NOT EXISTS historical_cost_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 关联信息
    reference_type VARCHAR(50), -- 来源：'SALES_ORDER', 'PURCHASE_ORDER'
    reference_id UUID,
    reference_number VARCHAR(100),
    
    -- 路线信息
    incoterm VARCHAR(20),
    port_of_loading VARCHAR(200),
    port_of_discharge VARCHAR(200),
    shipping_method VARCHAR(50),
    
    -- 费用信息
    cost_item_code VARCHAR(50),
    cost_item_name VARCHAR(200),
    category VARCHAR(100),
    amount DECIMAL(18, 4),
    currency VARCHAR(10),
    unit VARCHAR(50),
    unit_price DECIMAL(15, 4),
    
    -- 货物信息（用于AI参考）
    weight DECIMAL(15, 4),
    volume DECIMAL(15, 4),
    container_type VARCHAR(50),
    
    -- 时间信息
    transaction_date DATE, -- 交易日期
    
    notes TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. 创建索引
-- =====================================================
CREATE INDEX idx_cost_items_category ON cost_items(category_id);
CREATE INDEX idx_cost_items_active ON cost_items(is_active);
CREATE INDEX idx_cost_budgets_project ON cost_budgets(project_id);
CREATE INDEX idx_cost_budgets_status ON cost_budgets(status);
CREATE INDEX idx_cost_budget_items_budget ON cost_budget_items(budget_id);
CREATE INDEX idx_cost_inquiry_status ON cost_inquiry_records(status);
CREATE INDEX idx_historical_route ON historical_cost_data(port_of_loading, port_of_discharge, shipping_method);
CREATE INDEX idx_historical_date ON historical_cost_data(transaction_date);

-- 8. 创建触发器（自动更新时间戳）
-- =====================================================
CREATE TRIGGER update_cost_categories_updated_at BEFORE UPDATE ON cost_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cost_items_updated_at BEFORE UPDATE ON cost_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cost_budgets_updated_at BEFORE UPDATE ON cost_budgets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cost_budget_items_updated_at BEFORE UPDATE ON cost_budget_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cost_inquiry_records_updated_at BEFORE UPDATE ON cost_inquiry_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 9. 创建视图：费用预算汇总
-- =====================================================
CREATE OR REPLACE VIEW v_cost_budget_summary AS
SELECT 
    cb.id,
    cb.project_id,
    cb.version,
    cb.status,
    cb.incoterm,
    cb.port_of_loading,
    cb.port_of_discharge,
    cb.total_cost,
    cb.total_cost_cny,
    cb.currency,
    COUNT(cbi.id) as item_count,
    SUM(CASE WHEN cbi.status = 'CONFIRMED' THEN cbi.amount_cny ELSE 0 END) as confirmed_amount,
    SUM(CASE WHEN cbi.status = 'ESTIMATED' THEN cbi.amount_cny ELSE 0 END) as estimated_amount,
    cb.created_at,
    cb.updated_at
FROM cost_budgets cb
LEFT JOIN cost_budget_items cbi ON cb.id = cbi.budget_id
GROUP BY cb.id;

-- 10. 插入基础数据：费用分类
-- =====================================================
INSERT INTO cost_categories (code, name, name_cn, display_order) VALUES
('PRODUCTION', 'Production & Preparation', '生产与备货阶段', 1),
('DOMESTIC_LOGISTICS', 'Domestic Logistics', '国内物流与港口', 2),
('INTERNATIONAL_FREIGHT', 'International Freight', '国际运输', 3),
('CUSTOMS_DOCS', 'Customs & Documentation', '清关与单证', 4),
('INSURANCE_FINANCE', 'Insurance & Finance', '保险与金融', 5),
('DESTINATION_PORT', 'Destination Port Charges', '目的港费用', 6),
('OTHERS', 'Other Costs', '其他费用', 7)
ON CONFLICT (code) DO NOTHING;

-- 11. 插入基础数据：费用项目
-- =====================================================
INSERT INTO cost_items (category_id, code, name, name_cn, unit, calculation_method, incoterm_applicable, requires_inquiry, display_order) VALUES
-- 生产与备货阶段
((SELECT id FROM cost_categories WHERE code='PRODUCTION'), 'PRODUCT_COST', 'Product Cost', '产品成本', '元', 'FIXED', ARRAY['FOB', 'CFR', 'CIF', 'EXW'], false, 1),
((SELECT id FROM cost_categories WHERE code='PRODUCTION'), 'QC_INSPECTION', 'Quality Control & Inspection', '质检费用', '元/次', 'FIXED', ARRAY['FOB', 'CFR', 'CIF', 'EXW'], true, 2),
((SELECT id FROM cost_categories WHERE code='PRODUCTION'), 'CERTIFICATION', 'Product Certification', '产品认证费', '元', 'FIXED', ARRAY['FOB', 'CFR', 'CIF', 'EXW'], true, 3),
((SELECT id FROM cost_categories WHERE code='PRODUCTION'), 'PACKAGING', 'Packaging Materials', '包装费', '元', 'FIXED', ARRAY['FOB', 'CFR', 'CIF', 'EXW'], false, 4),

-- 国内物流与港口
((SELECT id FROM cost_categories WHERE code='DOMESTIC_LOGISTICS'), 'INLAND_FREIGHT', 'Inland Freight', '国内运输费', '元/柜', 'CONTAINER', ARRAY['FOB', 'CFR', 'CIF'], true, 1),
((SELECT id FROM cost_categories WHERE code='DOMESTIC_LOGISTICS'), 'THC', 'Terminal Handling Charge', '码头操作费', '元/柜', 'CONTAINER', ARRAY['FOB', 'CFR', 'CIF'], false, 2),
((SELECT id FROM cost_categories WHERE code='DOMESTIC_LOGISTICS'), 'DOC_FEE', 'Documentation Fee', '文件费', '元/票', 'FIXED', ARRAY['FOB', 'CFR', 'CIF'], false, 3),
((SELECT id FROM cost_categories WHERE code='DOMESTIC_LOGISTICS'), 'SEAL_FEE', 'Container Seal Fee', '封条费', '元/柜', 'CONTAINER', ARRAY['FOB', 'CFR', 'CIF'], false, 4),
((SELECT id FROM cost_categories WHERE code='DOMESTIC_LOGISTICS'), 'PORT_CONSTRUCTION', 'Port Construction Fee', '港建港杂费', '元/柜', 'CONTAINER', ARRAY['FOB', 'CFR', 'CIF'], false, 5),
((SELECT id FROM cost_categories WHERE code='DOMESTIC_LOGISTICS'), 'STORAGE_FEE', 'Storage Fee', '仓储费', '元/天', 'FIXED', ARRAY['FOB', 'CFR', 'CIF'], true, 6),

-- 国际运输
((SELECT id FROM cost_categories WHERE code='INTERNATIONAL_FREIGHT'), 'OCEAN_FREIGHT', 'Ocean Freight', '海运费', '$/柜', 'CONTAINER', ARRAY['CFR', 'CIF'], true, 1),
((SELECT id FROM cost_categories WHERE code='INTERNATIONAL_FREIGHT'), 'AIR_FREIGHT', 'Air Freight', '空运费', '$/kg', 'WEIGHT', ARRAY['CPT', 'CIP'], true, 2),
((SELECT id FROM cost_categories WHERE code='INTERNATIONAL_FREIGHT'), 'RAILWAY_FREIGHT', 'Railway Freight', '铁路运费', '$/柜', 'CONTAINER', ARRAY['CPT', 'CIP'], true, 3),
((SELECT id FROM cost_categories WHERE code='INTERNATIONAL_FREIGHT'), 'BAF', 'Bunker Adjustment Factor', '燃油附加费', '%', 'PERCENTAGE', ARRAY['CFR', 'CIF'], false, 4),
((SELECT id FROM cost_categories WHERE code='INTERNATIONAL_FREIGHT'), 'CAF', 'Currency Adjustment Factor', '货币调节费', '%', 'PERCENTAGE', ARRAY['CFR', 'CIF'], false, 5),
((SELECT id FROM cost_categories WHERE code='INTERNATIONAL_FREIGHT'), 'PSS', 'Peak Season Surcharge', '旺季附加费', '$/柜', 'CONTAINER', ARRAY['CFR', 'CIF'], false, 6),

-- 清关与单证
((SELECT id FROM cost_categories WHERE code='CUSTOMS_DOCS'), 'CUSTOMS_CLEARANCE', 'Customs Clearance Fee', '报关费', '元/票', 'FIXED', ARRAY['FOB', 'CFR', 'CIF'], false, 1),
((SELECT id FROM cost_categories WHERE code='CUSTOMS_DOCS'), 'CUSTOMS_INSPECTION', 'Customs Inspection Fee', '海关查验费', '元/次', 'FIXED', ARRAY['FOB', 'CFR', 'CIF'], true, 2),
((SELECT id FROM cost_categories WHERE code='CUSTOMS_DOCS'), 'CO_CERTIFICATE', 'Certificate of Origin', '原产地证', '元/份', 'FIXED', ARRAY['FOB', 'CFR', 'CIF'], false, 3),
((SELECT id FROM cost_categories WHERE code='CUSTOMS_DOCS'), 'COMMODITY_INSPECTION', 'Commodity Inspection Fee', '商检费', '%', 'PERCENTAGE', ARRAY['FOB', 'CFR', 'CIF'], false, 4),
((SELECT id FROM cost_categories WHERE code='CUSTOMS_DOCS'), 'EMBASSY_LEGALIZATION', 'Embassy Legalization', '使馆认证', '元/份', 'FIXED', ARRAY['FOB', 'CFR', 'CIF'], true, 5),

-- 保险与金融
((SELECT id FROM cost_categories WHERE code='INSURANCE_FINANCE'), 'CARGO_INSURANCE', 'Cargo Insurance', '货物保险', '%', 'PERCENTAGE', ARRAY['CIF', 'CIP'], true, 1),
((SELECT id FROM cost_categories WHERE code='INSURANCE_FINANCE'), 'FX_HANDLING', 'Foreign Exchange Handling Fee', '外汇结算费', '%', 'PERCENTAGE', ARRAY['FOB', 'CFR', 'CIF'], false, 2),
((SELECT id FROM cost_categories WHERE code='INSURANCE_FINANCE'), 'LC_OPENING', 'L/C Opening Fee', '开证费', '%', 'PERCENTAGE', ARRAY['FOB', 'CFR', 'CIF'], false, 3),
((SELECT id FROM cost_categories WHERE code='INSURANCE_FINANCE'), 'LC_NEGOTIATION', 'L/C Negotiation Fee', '议付费', '%', 'PERCENTAGE', ARRAY['FOB', 'CFR', 'CIF'], false, 4),

-- 目的港费用
((SELECT id FROM cost_categories WHERE code='DESTINATION_PORT'), 'IMPORT_DUTY', 'Import Duty', '进口关税', '%', 'PERCENTAGE', ARRAY['DDP'], true, 1),
((SELECT id FROM cost_categories WHERE code='DESTINATION_PORT'), 'VAT', 'Value Added Tax', '增值税', '%', 'PERCENTAGE', ARRAY['DDP'], true, 2),
((SELECT id FROM cost_categories WHERE code='DESTINATION_PORT'), 'DTHC', 'Destination Terminal Handling Charge', '目的港码头费', '$/柜', 'CONTAINER', ARRAY['DDP'], true, 3),
((SELECT id FROM cost_categories WHERE code='DESTINATION_PORT'), 'DEVANNING', 'Container Devanning Fee', '拆箱费', '$/CBM', 'VOLUME', ARRAY['DDP'], true, 4),
((SELECT id FROM cost_categories WHERE code='DESTINATION_PORT'), 'DEST_STORAGE', 'Destination Storage Fee', '目的港仓储费', '$/天', 'FIXED', ARRAY['DDP'], true, 5)
ON CONFLICT (category_id, code) DO NOTHING;

COMMENT ON TABLE cost_categories IS '费用分类表';
COMMENT ON TABLE cost_items IS '费用项目表';
COMMENT ON TABLE cost_budgets IS '费用预算表';
COMMENT ON TABLE cost_budget_items IS '费用预算明细表';
COMMENT ON TABLE cost_inquiry_records IS '费用询价记录表';
COMMENT ON TABLE historical_cost_data IS '历史费用数据表';
