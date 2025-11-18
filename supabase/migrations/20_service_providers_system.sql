-- =====================================================
-- 服务供应商管理系统
-- 创建时间: 2024-11-17
-- 说明: 管理各类服务供应商（物流、质检、保险、报关、货代）及询价记录
-- =====================================================

-- 1. 物流服务商表 (Logistics Providers)
-- =====================================================
-- 提供国内运输、仓储等物流服务的公司
CREATE TABLE IF NOT EXISTS logistics_providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 基本信息
    company_name VARCHAR(200) NOT NULL,
    company_code VARCHAR(50) UNIQUE,
    short_name VARCHAR(100),
    
    -- 联系方式
    contact_person VARCHAR(100),
    contact_title VARCHAR(50), -- 职位
    email VARCHAR(200),
    phone VARCHAR(50),
    mobile VARCHAR(50),
    wechat_id VARCHAR(100),
    address TEXT,
    website VARCHAR(200),
    
    -- 服务能力
    service_types TEXT[] DEFAULT '{}', -- 服务类型: DOMESTIC_TRUCK, WAREHOUSE, LOADING, PORT_SERVICE
    service_areas TEXT[] DEFAULT '{}', -- 服务区域: Shanghai-Ningbo, Guangzhou-Shenzhen
    transport_modes TEXT[] DEFAULT '{}', -- 运输方式: TRUCK, VAN, CONTAINER_TRUCK
    
    -- 车辆信息
    has_own_fleet BOOLEAN DEFAULT false, -- 是否有自有车队
    vehicle_types TEXT[] DEFAULT '{}', -- 车辆类型: 4.2M, 6.8M, 9.6M, 13M, 17.5M
    special_vehicles TEXT[] DEFAULT '{}', -- 特殊车辆: REFRIGERATED, FLATBED, TAIL_LIFT
    
    -- 仓储能力
    has_warehouse BOOLEAN DEFAULT false,
    warehouse_area DECIMAL(10,2), -- 仓库面积（平方米）
    warehouse_locations TEXT[] DEFAULT '{}', -- 仓库位置
    
    -- 评价信息
    rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER DEFAULT 0,
    total_orders INTEGER DEFAULT 0,
    on_time_rate DECIMAL(5,2), -- 准点率
    
    -- 财务信息
    payment_terms TEXT, -- 付款条件
    credit_limit DECIMAL(15,2), -- 信用额度
    
    -- 状态
    status VARCHAR(50) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    is_preferred BOOLEAN DEFAULT false, -- 是否优选供应商
    
    notes TEXT,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB,
    
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 质检机构表 (Inspection Agencies)
-- =====================================================
-- 提供产品质检、工厂审核等服务的第三方机构
CREATE TABLE IF NOT EXISTS inspection_agencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 基本信息
    agency_name VARCHAR(200) NOT NULL,
    agency_code VARCHAR(50) UNIQUE,
    short_name VARCHAR(100),
    
    -- 联系方式
    contact_person VARCHAR(100),
    contact_title VARCHAR(50),
    email VARCHAR(200),
    phone VARCHAR(50),
    mobile VARCHAR(50),
    wechat_id VARCHAR(100),
    address TEXT,
    website VARCHAR(200),
    
    -- 资质信息
    certifications TEXT[] DEFAULT '{}', -- 认证资质: ISO17020, CNAS, UKAS, ILAC
    license_number VARCHAR(100), -- 营业执照号
    license_expire_date DATE, -- 资质有效期
    
    -- 服务能力
    inspection_types TEXT[] DEFAULT '{}', -- 检验类型: PRE_PRODUCTION, DURING_PRODUCTION, PRE_SHIPMENT, LOADING_SUPERVISION, FACTORY_AUDIT
    industry_focus TEXT[] DEFAULT '{}', -- 行业聚焦: ELECTRONICS, TEXTILE, MACHINERY, FOOD, TOYS, FURNITURE
    test_capabilities TEXT[] DEFAULT '{}', -- 测试能力: ELECTRICAL, MECHANICAL, CHEMICAL, MATERIAL
    
    -- 服务区域
    service_countries TEXT[] DEFAULT '{}', -- 服务国家
    service_cities TEXT[] DEFAULT '{}', -- 服务城市
    
    -- 实验室信息
    has_lab BOOLEAN DEFAULT false, -- 是否有实验室
    lab_locations TEXT[] DEFAULT '{}', -- 实验室位置
    lab_certifications TEXT[] DEFAULT '{}', -- 实验室认证
    
    -- 评价信息
    rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER DEFAULT 0,
    total_inspections INTEGER DEFAULT 0,
    pass_rate DECIMAL(5,2), -- 通过率
    
    -- 费用信息
    typical_cost_range VARCHAR(100), -- 典型费用范围
    payment_terms TEXT,
    
    -- 状态
    status VARCHAR(50) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    is_preferred BOOLEAN DEFAULT false,
    
    notes TEXT,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB,
    
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 保险公司表 (Insurance Companies)
-- =====================================================
-- 提供货物保险、信用保险等服务的保险公司
CREATE TABLE IF NOT EXISTS insurance_companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 基本信息
    company_name VARCHAR(200) NOT NULL,
    company_code VARCHAR(50) UNIQUE,
    short_name VARCHAR(100),
    
    -- 联系方式
    contact_person VARCHAR(100),
    contact_title VARCHAR(50),
    email VARCHAR(200),
    phone VARCHAR(50),
    mobile VARCHAR(50),
    wechat_id VARCHAR(100),
    address TEXT,
    website VARCHAR(200),
    
    -- 资质信息
    license_number VARCHAR(100), -- 保险许可证号
    registration_capital DECIMAL(15,2), -- 注册资本
    solvency_ratio DECIMAL(5,2), -- 偿付能力充足率
    
    -- 保险产品
    insurance_types TEXT[] DEFAULT '{}', -- 保险类型: CARGO_INSURANCE, CREDIT_INSURANCE, LIABILITY_INSURANCE
    coverage_types TEXT[] DEFAULT '{}', -- 承保类型: ALL_RISKS, WPA, FPA, WAR_RISK, SRCC
    coverage_areas TEXT[] DEFAULT '{}', -- 承保区域: WORLDWIDE, ASIA, EUROPE, AMERICAS
    
    -- 承保能力
    max_coverage_amount DECIMAL(15,2), -- 最大承保金额
    min_premium DECIMAL(10,2), -- 最低保费
    typical_premium_rate VARCHAR(50), -- 典型费率范围
    
    -- 理赔信息
    claim_settlement_period INTEGER, -- 理赔周期（天）
    claim_settlement_rate DECIMAL(5,2), -- 理赔率
    
    -- 评价信息
    rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER DEFAULT 0,
    total_policies INTEGER DEFAULT 0,
    
    -- 财务信息
    payment_terms TEXT,
    
    -- 状态
    status VARCHAR(50) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    is_preferred BOOLEAN DEFAULT false,
    
    notes TEXT,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB,
    
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 报关行表 (Customs Brokers)
-- =====================================================
-- 提供报关、商检等服务的报关公司
CREATE TABLE IF NOT EXISTS customs_brokers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 基本信息
    broker_name VARCHAR(200) NOT NULL,
    broker_code VARCHAR(50) UNIQUE,
    short_name VARCHAR(100),
    
    -- 联系方式
    contact_person VARCHAR(100),
    contact_title VARCHAR(50),
    email VARCHAR(200),
    phone VARCHAR(50),
    mobile VARCHAR(50),
    wechat_id VARCHAR(100),
    address TEXT,
    website VARCHAR(200),
    
    -- 资质信息
    customs_code VARCHAR(100), -- 海关代码
    license_number VARCHAR(100), -- 报关企业注册登记证书号
    license_expire_date DATE,
    aeo_certification VARCHAR(50), -- AEO认证等级: ADVANCED, GENERAL
    
    -- 服务能力
    service_ports TEXT[] DEFAULT '{}', -- 服务港口: Shanghai, Ningbo, Shenzhen, Guangzhou
    service_types TEXT[] DEFAULT '{}', -- 服务类型: EXPORT, IMPORT, TRANSIT, BONDED
    licensed_products TEXT[] DEFAULT '{}', -- 许可产品: GENERAL, DANGEROUS, FOOD, MEDICAL, COSMETICS
    
    -- 专业能力
    special_capabilities TEXT[] DEFAULT '{}', -- 特殊能力: DRAWBACK, BONDED_WAREHOUSE, FREE_TRADE_ZONE
    has_inspection_service BOOLEAN DEFAULT false, -- 是否提供商检服务
    has_fumigation_service BOOLEAN DEFAULT false, -- 是否提供熏蒸服务
    
    -- 系统对接
    has_eport BOOLEAN DEFAULT false, -- 是否有电子口岸
    has_customs_system BOOLEAN DEFAULT false, -- 是否有报关系统对接
    
    -- 评价信息
    rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER DEFAULT 0,
    total_declarations INTEGER DEFAULT 0,
    clearance_time_avg INTEGER, -- 平均通关时间（小时）
    
    -- 费用信息
    typical_fee_range VARCHAR(100),
    payment_terms TEXT,
    
    -- 状态
    status VARCHAR(50) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    is_preferred BOOLEAN DEFAULT false,
    
    notes TEXT,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB,
    
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 国际货运代理表 (Freight Forwarders)
-- =====================================================
-- 提供国际运输、订舱、拖车等服务的货代公司
CREATE TABLE IF NOT EXISTS freight_forwarders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 基本信息
    company_name VARCHAR(200) NOT NULL,
    company_code VARCHAR(50) UNIQUE,
    short_name VARCHAR(100),
    
    -- 联系方式
    contact_person VARCHAR(100),
    contact_title VARCHAR(50),
    email VARCHAR(200),
    phone VARCHAR(50),
    mobile VARCHAR(50),
    wechat_id VARCHAR(100),
    address TEXT,
    website VARCHAR(200),
    
    -- 资质信息
    license_number VARCHAR(100), -- 货代许可证号
    nvocc_license VARCHAR(100), -- 无船承运人许可证
    iata_code VARCHAR(50), -- IATA代码
    fmc_license VARCHAR(100), -- FMC许可证号
    
    -- 服务能力
    transport_modes TEXT[] DEFAULT '{}', -- 运输方式: SEA_FCL, SEA_LCL, AIR, EXPRESS, RAIL, MULTIMODAL
    shipping_lines TEXT[] DEFAULT '{}', -- 合作船公司: MAERSK, MSC, COSCO, CMA, EVERGREEN
    airlines TEXT[] DEFAULT '{}', -- 合作航空公司: CA, MU, CZ
    service_routes TEXT[] DEFAULT '{}', -- 服务航线: China-USA, China-Europe, China-Southeast_Asia
    
    -- 港口服务
    main_ports TEXT[] DEFAULT '{}', -- 主要港口
    has_port_agent BOOLEAN DEFAULT false, -- 是否有港口代理
    
    -- 综合服务能力
    has_customs_clearance BOOLEAN DEFAULT false, -- 是否提供报关
    has_warehouse BOOLEAN DEFAULT false, -- 是否有仓库
    warehouse_locations TEXT[] DEFAULT '{}',
    has_trucking BOOLEAN DEFAULT false, -- 是否有拖车服务
    has_insurance BOOLEAN DEFAULT false, -- 是否提供保险
    has_consolidation BOOLEAN DEFAULT false, -- 是否有拼箱服务
    
    -- 系统对接
    tracking_system_url VARCHAR(200), -- 货物跟踪系统
    has_api BOOLEAN DEFAULT false, -- 是否有API对接
    
    -- 评价信息
    rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER DEFAULT 0,
    total_shipments INTEGER DEFAULT 0,
    on_time_rate DECIMAL(5,2), -- 准班率
    
    -- 费用信息
    payment_terms TEXT,
    credit_limit DECIMAL(15,2),
    
    -- 状态
    status VARCHAR(50) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    is_preferred BOOLEAN DEFAULT false,
    
    notes TEXT,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB,
    
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. 服务询价记录表 (Service Inquiry Records)
-- =====================================================
-- 统一管理所有服务类型的询价记录
CREATE TABLE IF NOT EXISTS service_inquiry_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 询价编号
    inquiry_number VARCHAR(50) UNIQUE NOT NULL,
    
    -- 关联信息
    project_id UUID, -- 关联项目
    cost_budget_id UUID, -- 关联费用预算
    cost_item_id UUID, -- 关联费用项
    
    -- 服务类型和供应商（多态关联）
    service_category VARCHAR(50) NOT NULL CHECK (service_category IN (
        'LOGISTICS', 'INSPECTION', 'INSURANCE', 'CUSTOMS', 'FREIGHT'
    )),
    provider_type VARCHAR(50) NOT NULL, -- 对应的表类型
    provider_id UUID NOT NULL, -- 对应表的ID
    provider_name VARCHAR(200), -- 冗余字段，供应商名称
    contact_person VARCHAR(100), -- 冗余字段，联系人
    
    -- 询价类型
    inquiry_type VARCHAR(100) NOT NULL, 
    -- LOGISTICS类型: DOMESTIC_TRANSPORT, WAREHOUSE, PORT_SERVICE, LOADING
    -- INSPECTION类型: PRE_PRODUCTION, DURING_PRODUCTION, PRE_SHIPMENT, LOADING_SUPERVISION, FACTORY_AUDIT
    -- INSURANCE类型: CARGO_INSURANCE, CREDIT_INSURANCE
    -- CUSTOMS类型: EXPORT_DECLARATION, IMPORT_DECLARATION, INSPECTION_CERTIFICATE
    -- FREIGHT类型: SEA_FCL, SEA_LCL, AIR_FREIGHT, EXPRESS, RAIL
    
    -- 询价详情（JSONB存储，根据类型不同结构不同）
    inquiry_details JSONB NOT NULL,
    
    -- 发送信息
    contact_method VARCHAR(50), -- EMAIL, WECHAT, PHONE, PLATFORM, IN_PERSON
    recipient_email VARCHAR(200),
    recipient_phone VARCHAR(50),
    recipient_wechat VARCHAR(100),
    email_subject VARCHAR(500),
    email_body TEXT,
    
    -- 状态跟踪
    status VARCHAR(50) DEFAULT 'DRAFT' CHECK (status IN (
        'DRAFT', 'PENDING', 'SENT', 'RECEIVED', 'QUOTED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'
    )),
    sent_at TIMESTAMPTZ,
    response_at TIMESTAMPTZ,
    follow_up_at TIMESTAMPTZ, -- 下次跟进时间
    
    -- 报价结果
    quoted_amount DECIMAL(15,2),
    quoted_currency VARCHAR(10) DEFAULT 'CNY',
    quoted_amount_cny DECIMAL(15,2), -- 人民币金额（统一计算）
    exchange_rate DECIMAL(10,4), -- 汇率
    
    -- 服务条款
    validity_period INTEGER, -- 报价有效期（天）
    payment_terms TEXT, -- 付款条件
    lead_time INTEGER, -- 服务周期/交期（天）
    special_terms TEXT, -- 特殊条款
    
    -- 比价信息
    is_best_offer BOOLEAN DEFAULT false, -- 是否最优报价
    comparison_notes TEXT, -- 比价说明
    
    -- 附件和备注
    notes TEXT,
    attachments TEXT[] DEFAULT '{}', -- 附件URL数组
    internal_notes TEXT, -- 内部备注
    
    metadata JSONB,
    
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 7. 创建索引
-- =====================================================

-- logistics_providers 索引
CREATE INDEX IF NOT EXISTS idx_logistics_providers_status ON logistics_providers(status);
CREATE INDEX IF NOT EXISTS idx_logistics_providers_rating ON logistics_providers(rating DESC);
CREATE INDEX IF NOT EXISTS idx_logistics_providers_preferred ON logistics_providers(is_preferred) WHERE is_preferred = true;
CREATE INDEX IF NOT EXISTS idx_logistics_providers_service_types ON logistics_providers USING GIN(service_types);

-- inspection_agencies 索引
CREATE INDEX IF NOT EXISTS idx_inspection_agencies_status ON inspection_agencies(status);
CREATE INDEX IF NOT EXISTS idx_inspection_agencies_rating ON inspection_agencies(rating DESC);
CREATE INDEX IF NOT EXISTS idx_inspection_agencies_preferred ON inspection_agencies(is_preferred) WHERE is_preferred = true;
CREATE INDEX IF NOT EXISTS idx_inspection_agencies_types ON inspection_agencies USING GIN(inspection_types);
CREATE INDEX IF NOT EXISTS idx_inspection_agencies_industry ON inspection_agencies USING GIN(industry_focus);

-- insurance_companies 索引
CREATE INDEX IF NOT EXISTS idx_insurance_companies_status ON insurance_companies(status);
CREATE INDEX IF NOT EXISTS idx_insurance_companies_rating ON insurance_companies(rating DESC);
CREATE INDEX IF NOT EXISTS idx_insurance_companies_preferred ON insurance_companies(is_preferred) WHERE is_preferred = true;
CREATE INDEX IF NOT EXISTS idx_insurance_companies_types ON insurance_companies USING GIN(insurance_types);

-- customs_brokers 索引
CREATE INDEX IF NOT EXISTS idx_customs_brokers_status ON customs_brokers(status);
CREATE INDEX IF NOT EXISTS idx_customs_brokers_rating ON customs_brokers(rating DESC);
CREATE INDEX IF NOT EXISTS idx_customs_brokers_preferred ON customs_brokers(is_preferred) WHERE is_preferred = true;
CREATE INDEX IF NOT EXISTS idx_customs_brokers_ports ON customs_brokers USING GIN(service_ports);

-- freight_forwarders 索引
CREATE INDEX IF NOT EXISTS idx_freight_forwarders_status ON freight_forwarders(status);
CREATE INDEX IF NOT EXISTS idx_freight_forwarders_rating ON freight_forwarders(rating DESC);
CREATE INDEX IF NOT EXISTS idx_freight_forwarders_preferred ON freight_forwarders(is_preferred) WHERE is_preferred = true;
CREATE INDEX IF NOT EXISTS idx_freight_forwarders_modes ON freight_forwarders USING GIN(transport_modes);
CREATE INDEX IF NOT EXISTS idx_freight_forwarders_routes ON freight_forwarders USING GIN(service_routes);

-- service_inquiry_records 索引
CREATE INDEX IF NOT EXISTS idx_service_inquiry_project ON service_inquiry_records(project_id);
CREATE INDEX IF NOT EXISTS idx_service_inquiry_cost_budget ON service_inquiry_records(cost_budget_id);
CREATE INDEX IF NOT EXISTS idx_service_inquiry_cost_item ON service_inquiry_records(cost_item_id);
CREATE INDEX IF NOT EXISTS idx_service_inquiry_provider ON service_inquiry_records(provider_type, provider_id);
CREATE INDEX IF NOT EXISTS idx_service_inquiry_category ON service_inquiry_records(service_category);
CREATE INDEX IF NOT EXISTS idx_service_inquiry_status ON service_inquiry_records(status);
CREATE INDEX IF NOT EXISTS idx_service_inquiry_sent_at ON service_inquiry_records(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_inquiry_number ON service_inquiry_records(inquiry_number);

-- =====================================================
-- 8. 创建触发器（自动更新时间戳）
-- =====================================================

-- 先删除可能存在的旧触发器
DROP TRIGGER IF EXISTS update_logistics_providers_updated_at ON logistics_providers;
DROP TRIGGER IF EXISTS update_inspection_agencies_updated_at ON inspection_agencies;
DROP TRIGGER IF EXISTS update_insurance_companies_updated_at ON insurance_companies;
DROP TRIGGER IF EXISTS update_customs_brokers_updated_at ON customs_brokers;
DROP TRIGGER IF EXISTS update_freight_forwarders_updated_at ON freight_forwarders;
DROP TRIGGER IF EXISTS update_service_inquiry_records_updated_at ON service_inquiry_records;

CREATE TRIGGER update_logistics_providers_updated_at 
    BEFORE UPDATE ON logistics_providers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inspection_agencies_updated_at 
    BEFORE UPDATE ON inspection_agencies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_insurance_companies_updated_at 
    BEFORE UPDATE ON insurance_companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customs_brokers_updated_at 
    BEFORE UPDATE ON customs_brokers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_freight_forwarders_updated_at 
    BEFORE UPDATE ON freight_forwarders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_inquiry_records_updated_at 
    BEFORE UPDATE ON service_inquiry_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 9. 创建询价编号生成函数
-- =====================================================

CREATE OR REPLACE FUNCTION generate_inquiry_number(service_cat VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
    prefix VARCHAR(10);
    year_month VARCHAR(6);
    seq_num INTEGER;
    new_number VARCHAR(50);
BEGIN
    -- 根据服务类别生成前缀
    prefix := CASE service_cat
        WHEN 'LOGISTICS' THEN 'INQ-LOG'
        WHEN 'INSPECTION' THEN 'INQ-INS'
        WHEN 'INSURANCE' THEN 'INQ-INR'
        WHEN 'CUSTOMS' THEN 'INQ-CUS'
        WHEN 'FREIGHT' THEN 'INQ-FRT'
        ELSE 'INQ-SRV'
    END;
    
    -- 获取当前年月
    year_month := TO_CHAR(NOW(), 'YYYYMM');
    
    -- 获取当月序号
    SELECT COALESCE(MAX(CAST(SUBSTRING(inquiry_number FROM '[0-9]+$') AS INTEGER)), 0) + 1
    INTO seq_num
    FROM service_inquiry_records
    WHERE inquiry_number LIKE prefix || '-' || year_month || '%';
    
    -- 生成编号: INQ-LOG-202411-00001
    new_number := prefix || '-' || year_month || '-' || LPAD(seq_num::TEXT, 5, '0');
    
    RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 10. 创建视图：服务供应商汇总
-- =====================================================

CREATE OR REPLACE VIEW v_service_providers_summary AS
SELECT 
    'LOGISTICS' as provider_type,
    id,
    company_name as provider_name,
    contact_person,
    email,
    phone,
    rating,
    total_orders as total_transactions,
    status,
    is_preferred
FROM logistics_providers
UNION ALL
SELECT 
    'INSPECTION' as provider_type,
    id,
    agency_name as provider_name,
    contact_person,
    email,
    phone,
    rating,
    total_inspections as total_transactions,
    status,
    is_preferred
FROM inspection_agencies
UNION ALL
SELECT 
    'INSURANCE' as provider_type,
    id,
    company_name as provider_name,
    contact_person,
    email,
    phone,
    rating,
    total_policies as total_transactions,
    status,
    is_preferred
FROM insurance_companies
UNION ALL
SELECT 
    'CUSTOMS' as provider_type,
    id,
    broker_name as provider_name,
    contact_person,
    email,
    phone,
    rating,
    total_declarations as total_transactions,
    status,
    is_preferred
FROM customs_brokers
UNION ALL
SELECT 
    'FREIGHT' as provider_type,
    id,
    company_name as provider_name,
    contact_person,
    email,
    phone,
    rating,
    total_shipments as total_transactions,
    status,
    is_preferred
FROM freight_forwarders;

COMMENT ON VIEW v_service_providers_summary IS '服务供应商汇总视图，用于统一查询所有类型的服务供应商';
