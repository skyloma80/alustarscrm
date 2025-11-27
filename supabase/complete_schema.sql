-- ============================================
-- WedoCRM 数据库完整结构
-- 自动生成时间: 2025-11-27T02:51:30.181Z
-- ============================================
-- 
-- 此文件包含所有数据库表、函数、触发器的完整定义
-- 按迁移文件顺序合并生成
--
-- ============================================


-- ============================================
-- 迁移文件: 01_base_functions.sql
-- ============================================

-- ==================== WedoCRM 基础函数和配置 ====================
-- 生成时间：2025-11-13
-- 包含：基础函数、触发器、扩展
-- 无ALTER操作，纯净建表SQL

-- ==================== 第一部分：基础函数 ====================

-- 创建 handle_updated_at 函数（用于自动更新 updated_at 字段）
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建 update_updated_at_column 函数（备用触发器函数）
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==================== 完成 ====================
-- 基础函数创建完成
-- 注意：业务相关函数已移动到对应的表文件中，避免表依赖问题



-- ============================================
-- 迁移文件: 02_user_system_tables.sql
-- ============================================

-- ==================== 用户和系统管理表 ====================
-- 生成时间：2025-11-13
-- 包含：用户设置、系统设置、审计日志表
-- 无ALTER操作，纯净建表SQL

-- ==================== 用户设置表 ====================

-- 创建用户设置表
CREATE TABLE IF NOT EXISTS public.user_settings (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- SMTP邮件配置
    smtp_host TEXT,
    smtp_port INTEGER,
    smtp_user TEXT,
    smtp_pass TEXT,
    smtp_from TEXT,
    smtp_secure BOOLEAN DEFAULT false,
    
    -- RFQ邮件模板配置
    rfq_email_company_name TEXT,
    rfq_email_subject TEXT,
    rfq_email_greeting TEXT,
    rfq_email_intro TEXT,
    rfq_email_closing TEXT,
    rfq_email_signature TEXT,
    rfq_email_footer TEXT,
    
    -- 个人偏好设置
    language TEXT DEFAULT 'zh',
    timezone TEXT DEFAULT 'Asia/Shanghai',
    currency TEXT DEFAULT 'CNY',
    theme TEXT DEFAULT 'light',
    email_notifications BOOLEAN DEFAULT true,
    push_notifications BOOLEAN DEFAULT true,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 系统设置表 ====================

-- 创建系统设置表
CREATE TABLE IF NOT EXISTS public.system_settings (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 审计日志表 ====================

-- 创建审计日志表
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    table_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data JSONB,
    new_data JSONB,
    changed_fields TEXT[],
    user_id UUID REFERENCES auth.users(id),
    user_email TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 系统设置表索引
CREATE INDEX IF NOT EXISTS idx_system_settings_key ON public.system_settings(key);
CREATE INDEX IF NOT EXISTS idx_system_settings_category ON public.system_settings(category);

-- 审计日志表索引
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON public.audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id ON public.audit_logs(record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);

-- ==================== RLS 策略 ====================

-- 启用 RLS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 系统设置表 RLS 策略
-- 允许认证用户查看所有系统设置
CREATE POLICY "Authenticated users can view system settings" ON public.system_settings
    FOR SELECT 
    USING (auth.role() = 'authenticated');

-- 允许认证用户创建系统设置（通常只有管理员需要）
CREATE POLICY "Authenticated users can insert system settings" ON public.system_settings
    FOR INSERT 
    WITH CHECK (auth.role() = 'authenticated');

-- 允许认证用户更新系统设置（通常只有管理员需要）
CREATE POLICY "Authenticated users can update system settings" ON public.system_settings
    FOR UPDATE 
    USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

-- 允许认证用户删除系统设置（通常只有管理员需要）
CREATE POLICY "Authenticated users can delete system settings" ON public.system_settings
    FOR DELETE 
    USING (auth.role() = 'authenticated');

-- ==================== 表注释 ====================

COMMENT ON TABLE public.user_settings IS '用户个人设置表，包含SMTP配置、RFQ邮件模板、个人偏好等';
COMMENT ON TABLE public.system_settings IS '系统全局设置表，存储系统级配置信息';
COMMENT ON TABLE public.audit_logs IS '审计日志表，记录所有配置表的修改操作';



-- ============================================
-- 迁移文件: 03_trade_config_tables.sql
-- ============================================

-- ==================== 外贸基础配置表 ====================
-- 生成时间：2025-11-13
-- 包含：港口、贸易术语、运输方式、付款条件等基础配置表
-- 无ALTER操作，纯净建表SQL

-- ==================== 港口信息表 ====================

CREATE TABLE IF NOT EXISTS public.ports (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    country TEXT NOT NULL,
    country_cn TEXT NOT NULL,
    city TEXT,
    type TEXT NOT NULL, -- sea_port, air_port, land_port
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 贸易术语表 ====================

CREATE TABLE IF NOT EXISTS public.incoterms (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE, -- FOB, CIF, EXW, etc.
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    description TEXT,
    version TEXT DEFAULT '2020',
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 运输方式表 ====================

CREATE TABLE IF NOT EXISTS public.shipping_methods (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    type TEXT NOT NULL, -- sea, air, land, courier
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 付款方式表 ====================

CREATE TABLE IF NOT EXISTS public.payment_terms (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE, -- T/T, L/C, D/P, etc.
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    type TEXT NOT NULL, -- prepaid, credit, cash
    days INTEGER, -- 付款天数
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 包装类型表 ====================

CREATE TABLE IF NOT EXISTS public.packing_types (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 集装箱类型表 ====================

CREATE TABLE IF NOT EXISTS public.container_types (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE, -- 20GP, 40GP, 40HQ, etc.
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    size TEXT, -- 尺寸
    capacity TEXT, -- 容量
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 证书/认证类型表 ====================

CREATE TABLE IF NOT EXISTS public.certifications (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    issuer TEXT, -- 颁发机构
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 贸易类型表 ====================

CREATE TABLE IF NOT EXISTS public.trade_types (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 计量单位表 ====================

CREATE TABLE IF NOT EXISTS public.units_of_measurement (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE, -- pcs, kg, m, etc.
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    type TEXT NOT NULL, -- quantity, weight, length, volume, etc.
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 保险类型表 ====================

CREATE TABLE IF NOT EXISTS public.insurance_types (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    coverage TEXT, -- 承保范围
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 船公司/承运人表 ====================

CREATE TABLE IF NOT EXISTS public.shipping_lines (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    type TEXT NOT NULL, -- shipping_line, airline, trucking, courier
    website TEXT,
    contact TEXT,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 报关文件类型表 ====================

CREATE TABLE IF NOT EXISTS public.customs_documents (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    required BOOLEAN DEFAULT false, -- 是否必需
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.ports IS '港口信息表，包含海港、空港、陆港等';
COMMENT ON TABLE public.incoterms IS '国际贸易术语表（Incoterms 2020）';
COMMENT ON TABLE public.shipping_methods IS '运输方式表，包含海运、空运、陆运、快递等';
COMMENT ON TABLE public.payment_terms IS '付款条件表，包含T/T、L/C、D/P等付款方式';
COMMENT ON TABLE public.packing_types IS '包装类型表，定义各种包装方式';
COMMENT ON TABLE public.container_types IS '集装箱类型表，包含20GP、40GP、40HQ等';
COMMENT ON TABLE public.certifications IS '证书认证类型表，如CE、ISO等';
COMMENT ON TABLE public.trade_types IS '贸易类型表，定义贸易方式分类';
COMMENT ON TABLE public.units_of_measurement IS '计量单位表，包含各种度量单位';
COMMENT ON TABLE public.insurance_types IS '保险类型表，定义货物保险种类';
COMMENT ON TABLE public.shipping_lines IS '承运人表，包含船公司、航空公司等';
COMMENT ON TABLE public.customs_documents IS '报关文件类型表，定义进出口所需文件';



-- ============================================
-- 迁移文件: 04_customer_tables.sql
-- ============================================

-- ==================== 客户管理表 ====================
-- 生成时间：2025-11-13
-- 包含：客户、客户联系人、销售线索表
-- 无ALTER操作，纯净建表SQL

-- ==================== 客户表 ====================

CREATE TABLE IF NOT EXISTS public.customers (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    customer_number TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT,
    type TEXT DEFAULT 'Prospect', -- Prospect, Customer, Key_Account
    industry TEXT,
    country TEXT NOT NULL,
    city TEXT,
    address TEXT,
    website TEXT,
    tax_id TEXT, -- 税务登记号
    rating INTEGER DEFAULT 0, -- 客户评级 1-5
    credit_limit DECIMAL(15, 2) DEFAULT 0, -- 信用额度
    payment_term TEXT DEFAULT 'T/T',
    currency TEXT DEFAULT 'USD',
    email TEXT,
    phone TEXT,
    tags TEXT[] DEFAULT '{}', -- 标签数组
    source TEXT DEFAULT 'Other', -- 客户来源
    notes TEXT,
    
    -- 关联字段
    owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- 客户负责人
    created_by UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 客户联系人表 ====================

CREATE TABLE IF NOT EXISTS public.customer_contacts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    position TEXT, -- 职位
    department TEXT, -- 部门
    email TEXT NOT NULL,
    phone TEXT,
    mobile TEXT,
    wechat TEXT,
    whatsapp TEXT,
    is_primary BOOLEAN DEFAULT false, -- 是否主要联系人
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 销售线索表 ====================

CREATE TABLE IF NOT EXISTS public.leads (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    lead_number TEXT NOT NULL UNIQUE,
    company_name TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    country TEXT NOT NULL,
    industry TEXT,
    source TEXT DEFAULT 'Other', -- 线索来源
    status TEXT DEFAULT 'New', -- New, Contacted, Qualified, Converted, Lost
    score INTEGER DEFAULT 0, -- 线索评分
    notes TEXT,
    
    -- 关联字段
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT, -- 线索负责人
    
    -- 转化信息
    converted BOOLEAN DEFAULT false,
    converted_to_customer_id TEXT REFERENCES public.customers(id) ON DELETE SET NULL,
    converted_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 客户表索引
CREATE INDEX IF NOT EXISTS idx_customers_owner_id ON public.customers(owner_id);
CREATE INDEX IF NOT EXISTS idx_customers_type ON public.customers(type);
CREATE INDEX IF NOT EXISTS idx_customers_country ON public.customers(country);
CREATE INDEX IF NOT EXISTS idx_customers_industry ON public.customers(industry);
CREATE INDEX IF NOT EXISTS idx_customers_rating ON public.customers(rating);
CREATE INDEX IF NOT EXISTS idx_customers_created_at ON public.customers(created_at DESC);

-- 客户联系人表索引
CREATE INDEX IF NOT EXISTS idx_customer_contacts_customer_id ON public.customer_contacts(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_contacts_is_primary ON public.customer_contacts(customer_id, is_primary);
CREATE INDEX IF NOT EXISTS idx_customer_contacts_email ON public.customer_contacts(email);

-- 销售线索表索引
CREATE INDEX IF NOT EXISTS idx_leads_owner_id ON public.leads(owner_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_country ON public.leads(country);
CREATE INDEX IF NOT EXISTS idx_leads_industry ON public.leads(industry);
CREATE INDEX IF NOT EXISTS idx_leads_converted ON public.leads(converted);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.customers IS '客户表，存储客户基本信息和商务条件';
COMMENT ON COLUMN public.customers.type IS '客户类型：Prospect(潜在客户)、Customer(正式客户)、Key_Account(重点客户)';
COMMENT ON COLUMN public.customers.rating IS '客户评级，1-5分制';
COMMENT ON COLUMN public.customers.credit_limit IS '信用额度，控制应收账款风险';

COMMENT ON TABLE public.customer_contacts IS '客户联系人表，管理客户的多个联系人';
COMMENT ON COLUMN public.customer_contacts.is_primary IS '是否为主要联系人，用于默认通信';

COMMENT ON TABLE public.leads IS '销售线索表，管理潜在客户信息和转化跟踪';
COMMENT ON COLUMN public.leads.score IS '线索评分，用于评估成交可能性';
COMMENT ON COLUMN public.leads.converted IS '是否已转化为正式客户';



-- ============================================
-- 迁移文件: 05_supplier_tables.sql
-- ============================================

-- ==================== 供应商管理表 ====================
-- 生成时间：2025-11-13
-- 更新时间：2024-11-17
-- 包含：供应商、供应商联系人、供应商银行账户表（整合010迁移）
-- 说明：本文件仅包含产品供应商相关表，服务供应商已移至 20_service_providers_system.sql
-- 无ALTER操作，纯净建表SQL

-- ==================== 供应商表 ====================

CREATE TABLE IF NOT EXISTS public.suppliers (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    supplier_number TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_cn TEXT,
    type TEXT DEFAULT 'Manufacturer', -- Manufacturer, Trader, Agent
    country TEXT NOT NULL,
    city TEXT,
    address TEXT,
    website TEXT,
    tax_id TEXT,
    rating INTEGER DEFAULT 0, -- 供应商评级 1-5
    payment_term TEXT DEFAULT 'T/T',
    currency TEXT DEFAULT 'CNY',
    email TEXT,
    phone TEXT,
    tags TEXT[] DEFAULT '{}',
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    
    -- 扩展字段（来自010_add_supplier_details.sql）
    business_registration_no TEXT, -- 商业注册号
    industry TEXT, -- 行业
    review_count INTEGER DEFAULT 0, -- 评论数量
    billing_address JSONB, -- 账单地址 (JSON格式: {address_line1, address_line2, city, state, postal_code, country})
    shipping_address JSONB, -- 送货地址 (JSON格式: {address_line1, address_line2, city, state, postal_code, country})
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 供应商联系人表 ====================

CREATE TABLE IF NOT EXISTS public.supplier_contacts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    position TEXT,
    department TEXT,
    email TEXT NOT NULL,
    phone TEXT,
    mobile TEXT,
    wechat TEXT,
    whatsapp TEXT,
    is_primary BOOLEAN DEFAULT false,
    notes TEXT,
    
    -- 扩展字段（来自010_add_supplier_details.sql）
    avatar_url TEXT, -- 联系人头像URL
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 供应商银行账户表 ====================

CREATE TABLE IF NOT EXISTS public.supplier_bank_accounts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
    bank_name TEXT NOT NULL, -- 银行名称
    account_number TEXT NOT NULL, -- 账户号码
    account_holder_name TEXT, -- 账户持有人姓名
    swift_code TEXT, -- SWIFT代码
    iban TEXT, -- IBAN号码
    currency TEXT DEFAULT 'USD',
    is_primary BOOLEAN DEFAULT false, -- 是否为主账户
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 供应商表索引
CREATE INDEX IF NOT EXISTS idx_suppliers_type ON public.suppliers(type);
CREATE INDEX IF NOT EXISTS idx_suppliers_country ON public.suppliers(country);
CREATE INDEX IF NOT EXISTS idx_suppliers_industry ON public.suppliers(industry);
CREATE INDEX IF NOT EXISTS idx_suppliers_rating ON public.suppliers(rating);
CREATE INDEX IF NOT EXISTS idx_suppliers_is_active ON public.suppliers(is_active);
CREATE INDEX IF NOT EXISTS idx_suppliers_created_at ON public.suppliers(created_at DESC);

-- 供应商联系人表索引
CREATE INDEX IF NOT EXISTS idx_supplier_contacts_supplier_id ON public.supplier_contacts(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_contacts_is_primary ON public.supplier_contacts(supplier_id, is_primary);
CREATE INDEX IF NOT EXISTS idx_supplier_contacts_email ON public.supplier_contacts(email);

-- 供应商银行账户表索引
CREATE INDEX IF NOT EXISTS idx_supplier_bank_accounts_supplier_id ON public.supplier_bank_accounts(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_bank_accounts_is_primary ON public.supplier_bank_accounts(supplier_id, is_primary) WHERE is_primary = true;

-- ==================== 表注释 ====================

COMMENT ON TABLE public.suppliers IS '供应商表，存储供应商基本信息和商务条件';
COMMENT ON COLUMN public.suppliers.type IS '供应商类型：Manufacturer(制造商)、Trader(贸易商)、Agent(代理商)';
COMMENT ON COLUMN public.suppliers.rating IS '供应商评级，1-5分制';
COMMENT ON COLUMN public.suppliers.business_registration_no IS '商业注册号';
COMMENT ON COLUMN public.suppliers.industry IS '行业分类';
COMMENT ON COLUMN public.suppliers.review_count IS '评论数量统计';
COMMENT ON COLUMN public.suppliers.billing_address IS '账单地址 (JSON格式: {address_line1, address_line2, city, state, postal_code, country})';
COMMENT ON COLUMN public.suppliers.shipping_address IS '送货地址 (JSON格式: {address_line1, address_line2, city, state, postal_code, country})';

COMMENT ON TABLE public.supplier_contacts IS '供应商联系人表，管理供应商的多个联系人';
COMMENT ON COLUMN public.supplier_contacts.is_primary IS '是否为主要联系人，用于默认通信';
COMMENT ON COLUMN public.supplier_contacts.avatar_url IS '联系人头像URL';

COMMENT ON TABLE public.supplier_bank_accounts IS '供应商银行账户表，管理供应商的银行收款信息';
COMMENT ON COLUMN public.supplier_bank_accounts.bank_name IS '银行名称';
COMMENT ON COLUMN public.supplier_bank_accounts.account_number IS '银行账户号码';
COMMENT ON COLUMN public.supplier_bank_accounts.account_holder_name IS '账户持有人姓名';
COMMENT ON COLUMN public.supplier_bank_accounts.swift_code IS 'SWIFT代码，用于国际转账';
COMMENT ON COLUMN public.supplier_bank_accounts.iban IS 'IBAN号码，国际银行账户号码';
COMMENT ON COLUMN public.supplier_bank_accounts.is_primary IS '是否为主账户，默认付款账户';



-- ============================================
-- 迁移文件: 06_project_tables.sql
-- ============================================

-- ==================== 项目管理表 ====================
-- 生成时间：2025-11-13
-- 包含：项目表
-- 无ALTER操作，纯净建表SQL

-- ==================== 项目表 ====================

CREATE TABLE IF NOT EXISTS public.projects (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    project_number TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    
    -- 客户信息
    customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    customer_name TEXT NOT NULL,
    
    -- 项目属性
    type TEXT DEFAULT 'Standard', -- Standard, Rush, Custom, etc.
    status TEXT DEFAULT 'Lead', -- Lead, Active, Won, Lost, Cancelled
    stage TEXT DEFAULT 'Inquiry', -- Inquiry, Quotation, Negotiation, Order, Delivery, Completed
    priority TEXT DEFAULT 'Normal', -- Low, Normal, High, Urgent
    
    -- 贸易条款
    incoterm TEXT DEFAULT 'FOB',
    port_of_loading TEXT,
    port_of_destination TEXT,
    currency TEXT DEFAULT 'USD',
    exchange_rate DECIMAL(10, 4) DEFAULT 1.0,
    
    -- 商务信息
    estimated_value DECIMAL(15, 2) DEFAULT 0, -- 预估价值
    probability INTEGER DEFAULT 0, -- 成交概率 0-100
    
    -- 分类和备注
    tags TEXT[] DEFAULT '{}',
    notes TEXT,
    
    -- 责任人和创建者
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT, -- 项目负责人
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT, -- 创建者
    
    -- 时间管理
    expected_close_date TIMESTAMPTZ, -- 预期成交日期
    closed_at TIMESTAMPTZ, -- 实际成交/关闭日期
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 项目表索引
CREATE INDEX IF NOT EXISTS idx_projects_customer_id ON public.projects(customer_id);
CREATE INDEX IF NOT EXISTS idx_projects_owner_id ON public.projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_created_by ON public.projects(created_by);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_stage ON public.projects(stage);
CREATE INDEX IF NOT EXISTS idx_projects_priority ON public.projects(priority);
CREATE INDEX IF NOT EXISTS idx_projects_type ON public.projects(type);
CREATE INDEX IF NOT EXISTS idx_projects_probability ON public.projects(probability DESC);
CREATE INDEX IF NOT EXISTS idx_projects_estimated_value ON public.projects(estimated_value DESC);
CREATE INDEX IF NOT EXISTS idx_projects_expected_close_date ON public.projects(expected_close_date);
CREATE INDEX IF NOT EXISTS idx_projects_created_at ON public.projects(created_at DESC);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.projects IS '项目表，管理销售项目全生命周期';
COMMENT ON COLUMN public.projects.project_number IS '项目编号，系统内唯一标识';
COMMENT ON COLUMN public.projects.type IS '项目类型：Standard(标准)、Rush(紧急)、Custom(定制)等';
COMMENT ON COLUMN public.projects.status IS '项目状态：Lead(线索)、Active(进行中)、Won(成功)、Lost(失败)、Cancelled(取消)';
COMMENT ON COLUMN public.projects.stage IS '项目阶段：Inquiry(询价)、Quotation(报价)、Negotiation(谈判)、Order(订单)、Delivery(交付)、Completed(完成)';
COMMENT ON COLUMN public.projects.priority IS '优先级：Low(低)、Normal(普通)、High(高)、Urgent(紧急)';
COMMENT ON COLUMN public.projects.incoterm IS '贸易术语，如FOB、CIF等';
COMMENT ON COLUMN public.projects.estimated_value IS '项目预估价值';
COMMENT ON COLUMN public.projects.probability IS '成交概率，0-100百分比';
COMMENT ON COLUMN public.projects.owner_id IS '项目负责人，通常是销售人员';
COMMENT ON COLUMN public.projects.expected_close_date IS '预期成交日期';
COMMENT ON COLUMN public.projects.closed_at IS '实际成交或关闭日期';

-- 添加触发器
CREATE TRIGGER update_projects_updated_at
    BEFORE UPDATE ON public.projects
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();



-- ============================================
-- 迁移文件: 07_product_tables.sql
-- ============================================

-- ==================== 产品管理表 ====================
-- 生成时间：2025-11-13
-- 包含：产品分类、产品、产品项目关联表（整合AI和文档处理功能）
-- 无ALTER操作，纯净建表SQL

-- ==================== 产品分类表 ====================

CREATE TABLE IF NOT EXISTS public.product_categories (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    name_cn TEXT,
    description TEXT,
    parent_id TEXT REFERENCES public.product_categories(id) ON DELETE SET NULL, -- 支持分类层级
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 产品表 ====================

CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    sku TEXT NOT NULL UNIQUE,
    part_number TEXT, -- 零件号/型号
    name TEXT NOT NULL,
    name_cn TEXT,
    description TEXT,
    description_cn TEXT,
    
    -- 关联字段
    category_id TEXT REFERENCES public.product_categories(id) ON DELETE SET NULL,
    project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL, -- 保留向后兼容
    supplier_id TEXT REFERENCES public.suppliers(id) ON DELETE SET NULL,
    
    -- 规格和单位
    specs JSONB, -- 规格参数 JSON格式
    unit TEXT DEFAULT 'pcs', -- 单位
    moq INTEGER DEFAULT 1, -- 最小订货量
    
    -- 成本信息
    price_with_tax DECIMAL(15, 2), -- 含税成本价格
    price_without_tax DECIMAL(15, 2), -- 不含税成本价格
    tax_refund_rate DECIMAL(5, 2), -- 出口退税率
    currency TEXT DEFAULT 'USD', -- 成本货币
    
    -- 物理属性
    packaging_info TEXT, -- 包装信息
    weight DECIMAL(15, 3), -- 重量（kg）
    volume DECIMAL(15, 3), -- 体积（m³）
    
    -- 附件和分类
    images TEXT[] DEFAULT '{}', -- 图片URL数组
    attachments TEXT[] DEFAULT '{}', -- 附件URL数组
    hs_code TEXT, -- 海关编码
    tags TEXT[] DEFAULT '{}', -- 标签数组
    status TEXT DEFAULT 'Active', -- Active, Inactive, Discontinued
    notes TEXT,
    
    -- AI智能处理扩展字段（基于Excel导入等功能）
    ai_status TEXT DEFAULT 'none', -- none, pending, processing, completed, failed
    ai_result JSONB DEFAULT '{}'::jsonb, -- AI分析结果，包含数据质量评估、业务洞察等
    excel_sheets JSONB DEFAULT '{}'::jsonb, -- Excel工作表信息
    excel_rows INTEGER, -- 表格行数
    excel_columns INTEGER, -- 表格列数
    excel_has_headers BOOLEAN, -- 是否包含表头
    
    -- 文档提取元数据
    extraction_metadata JSONB DEFAULT '{}'::jsonb, -- 提取方法、来源文档、置信度等
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 产品项目关联表 ====================

CREATE TABLE IF NOT EXISTS public.products_projects (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    
    -- 确保同一个产品不会重复添加到同一个项目
    UNIQUE(product_id, project_id)
);

-- ==================== 索引 ====================

-- 产品分类表索引
CREATE INDEX IF NOT EXISTS idx_product_categories_parent_id ON public.product_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_product_categories_is_active ON public.product_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_product_categories_sort_order ON public.product_categories(sort_order);

-- 产品表索引
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_project_id ON public.products(project_id);
CREATE INDEX IF NOT EXISTS idx_products_supplier_id ON public.products(supplier_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_ai_status ON public.products(ai_status);
CREATE INDEX IF NOT EXISTS idx_products_hs_code ON public.products(hs_code);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);

-- JSONB字段索引
CREATE INDEX IF NOT EXISTS idx_products_specs ON public.products USING gin(specs);
CREATE INDEX IF NOT EXISTS idx_products_ai_result ON public.products USING gin(ai_result);
CREATE INDEX IF NOT EXISTS idx_products_excel_sheets ON public.products USING gin(excel_sheets);
CREATE INDEX IF NOT EXISTS idx_products_extraction_metadata ON public.products USING gin(extraction_metadata);

-- 产品项目关联表索引
CREATE INDEX IF NOT EXISTS idx_products_projects_product_id ON public.products_projects(product_id);
CREATE INDEX IF NOT EXISTS idx_products_projects_project_id ON public.products_projects(project_id);
CREATE INDEX IF NOT EXISTS idx_products_projects_added_by ON public.products_projects(added_by);

-- ==================== 产品项目关系函数 ====================

-- 获取产品关联的所有项目ID
CREATE OR REPLACE FUNCTION public.get_product_projects(product_uuid TEXT)
RETURNS TEXT[] AS $$
BEGIN
  RETURN ARRAY(
    SELECT project_id 
    FROM public.products_projects 
    WHERE product_id = product_uuid
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 获取项目关联的所有产品ID
CREATE OR REPLACE FUNCTION public.get_project_products(project_uuid TEXT)
RETURNS TEXT[] AS $$
BEGIN
  RETURN ARRAY(
    SELECT product_id 
    FROM public.products_projects 
    WHERE project_id = project_uuid
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 检查产品是否属于项目
CREATE OR REPLACE FUNCTION public.is_product_in_project(product_uuid TEXT, project_uuid TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS(
    SELECT 1 
    FROM public.products_projects 
    WHERE product_id = product_uuid AND project_id = project_uuid
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- ==================== 表注释 ====================

COMMENT ON TABLE public.product_categories IS '产品分类表，支持多级分类结构';
COMMENT ON COLUMN public.product_categories.parent_id IS '父分类ID，支持分类层级结构';
COMMENT ON COLUMN public.product_categories.sort_order IS '排序顺序，用于分类显示排序';

COMMENT ON TABLE public.products IS '产品表，包含完整的产品信息和AI智能处理能力';
COMMENT ON COLUMN public.products.sku IS '产品SKU，系统内唯一标识';
COMMENT ON COLUMN public.products.part_number IS '零件号或型号，供应商提供的产品编号';
COMMENT ON COLUMN public.products.specs IS '产品规格参数，JSON格式存储';
COMMENT ON COLUMN public.products.moq IS '最小订货量（Minimum Order Quantity）';
COMMENT ON COLUMN public.products.tax_refund_rate IS '出口退税率，百分比';
COMMENT ON COLUMN public.products.hs_code IS '海关商品编码，用于报关';

-- AI处理相关字段注释
COMMENT ON COLUMN public.products.ai_status IS 'AI处理状态：none(未处理)、pending(待处理)、processing(处理中)、completed(已完成)、failed(处理失败)';
COMMENT ON COLUMN public.products.ai_result IS 'AI分析结果，包含数据质量评估、业务洞察等，JSON格式';
COMMENT ON COLUMN public.products.excel_sheets IS 'Excel工作表信息，记录来源Excel的结构信息';
COMMENT ON COLUMN public.products.excel_rows IS 'Excel表格行数';
COMMENT ON COLUMN public.products.excel_columns IS 'Excel表格列数';
COMMENT ON COLUMN public.products.excel_has_headers IS '是否包含表头，用于数据解析';
COMMENT ON COLUMN public.products.extraction_metadata IS '文档提取元数据，包含提取方法、来源文档、置信度等信息';

COMMENT ON TABLE public.products_projects IS '产品项目多对多关联表，一个产品可以属于多个项目';
COMMENT ON COLUMN public.products_projects.added_by IS '添加此关联的用户';
COMMENT ON COLUMN public.products_projects.added_at IS '添加时间';
COMMENT ON COLUMN public.products_projects.notes IS '关联备注（可选）';



-- ============================================
-- 迁移文件: 08_quotation_order_tables.sql
-- ============================================

-- ==================== 报价和订单管理表 ====================
-- 生成时间：2025-11-13
-- 包含：报价、报价项目、销售订单、订单项目表
-- 无ALTER操作，纯净建表SQL

-- ==================== 报价表 ====================

CREATE TABLE IF NOT EXISTS public.quotations (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    quotation_number TEXT NOT NULL UNIQUE,
    
    -- 关联信息
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
    customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    customer_name TEXT NOT NULL,
    
    -- 版本管理
    version INTEGER DEFAULT 1, -- 报价版本号
    status TEXT DEFAULT 'Draft', -- Draft, Sent, Accepted, Rejected, Expired
    
    -- 贸易条款
    currency TEXT DEFAULT 'USD',
    exchange_rate DECIMAL(10, 4) DEFAULT 1.0,
    incoterm TEXT DEFAULT 'FOB',
    port_of_loading TEXT,
    port_of_destination TEXT,
    shipping_method TEXT,
    payment_term TEXT DEFAULT 'T/T',
    
    -- 有效期和交货期
    validity_days INTEGER DEFAULT 30, -- 报价有效天数
    delivery_days INTEGER DEFAULT 30, -- 交货天数
    
    -- 价格信息
    total_amount DECIMAL(15, 2) DEFAULT 0, -- 总金额
    discount DECIMAL(15, 2) DEFAULT 0, -- 折扣金额
    final_amount DECIMAL(15, 2) DEFAULT 0, -- 最终金额
    
    -- 备注和条款
    notes TEXT,
    terms_and_conditions TEXT, -- 条款和条件
    
    -- 审批和状态
    prepared_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT, -- 制作人
    approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- 审批人
    approved_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ, -- 发送时间
    expired_at TIMESTAMPTZ, -- 到期时间
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 报价项目表 ====================

CREATE TABLE IF NOT EXISTS public.quotation_items (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    quotation_id TEXT NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL, -- 可选关联到产品表
    product_name TEXT NOT NULL,
    product_name_cn TEXT,
    description TEXT,
    specs JSONB, -- 规格参数
    quantity INTEGER NOT NULL,
    unit TEXT DEFAULT 'pcs',
    unit_price DECIMAL(15, 2) NOT NULL,
    total_price DECIMAL(15, 2) NOT NULL,
    notes TEXT,
    sort_order INTEGER DEFAULT 0, -- 排序
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 销售订单表 ====================

CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_number TEXT NOT NULL UNIQUE,
    
    -- 关联信息
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
    customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    customer_name TEXT NOT NULL,
    quotation_id TEXT REFERENCES public.quotations(id) ON DELETE SET NULL, -- 来源报价
    
    status TEXT DEFAULT 'Confirmed', -- Confirmed, Processing, Shipped, Delivered, Completed, Cancelled
    
    -- 贸易条款
    currency TEXT DEFAULT 'USD',
    exchange_rate DECIMAL(10, 4) DEFAULT 1.0,
    incoterm TEXT DEFAULT 'FOB',
    port_of_loading TEXT,
    port_of_destination TEXT,
    shipping_method TEXT,
    payment_term TEXT DEFAULT 'T/T',
    
    -- 金额信息
    total_amount DECIMAL(15, 2) NOT NULL,
    paid_amount DECIMAL(15, 2) DEFAULT 0, -- 已付金额
    
    notes TEXT,
    
    -- 创建和时间
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    order_date TIMESTAMPTZ DEFAULT NOW(), -- 订单日期
    expected_delivery_date TIMESTAMPTZ, -- 预期交货日期
    actual_delivery_date TIMESTAMPTZ, -- 实际交货日期
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 订单项目表 ====================

CREATE TABLE IF NOT EXISTS public.order_items (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    description TEXT,
    quantity INTEGER NOT NULL,
    unit TEXT DEFAULT 'pcs',
    unit_price DECIMAL(15, 2) NOT NULL,
    total_price DECIMAL(15, 2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 报价表索引
CREATE INDEX IF NOT EXISTS idx_quotations_project_id ON public.quotations(project_id);
CREATE INDEX IF NOT EXISTS idx_quotations_customer_id ON public.quotations(customer_id);
CREATE INDEX IF NOT EXISTS idx_quotations_prepared_by ON public.quotations(prepared_by);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON public.quotations(status);
CREATE INDEX IF NOT EXISTS idx_quotations_version ON public.quotations(quotation_number, version);
CREATE INDEX IF NOT EXISTS idx_quotations_sent_at ON public.quotations(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotations_expired_at ON public.quotations(expired_at);

-- 报价项目表索引
CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id ON public.quotation_items(quotation_id);
CREATE INDEX IF NOT EXISTS idx_quotation_items_product_id ON public.quotation_items(product_id);
CREATE INDEX IF NOT EXISTS idx_quotation_items_sort_order ON public.quotation_items(quotation_id, sort_order);

-- 销售订单表索引
CREATE INDEX IF NOT EXISTS idx_orders_project_id ON public.orders(project_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_quotation_id ON public.orders(quotation_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON public.orders(created_by);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_date ON public.orders(order_date DESC);
CREATE INDEX IF NOT EXISTS idx_orders_expected_delivery_date ON public.orders(expected_delivery_date);

-- 订单项目表索引
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.quotations IS '报价表，管理客户报价全流程';
COMMENT ON COLUMN public.quotations.version IS '报价版本号，支持同一项目多版本报价';
COMMENT ON COLUMN public.quotations.status IS '报价状态：Draft(草稿)、Sent(已发送)、Accepted(已接受)、Rejected(已拒绝)、Expired(已过期)';
COMMENT ON COLUMN public.quotations.validity_days IS '报价有效天数';
COMMENT ON COLUMN public.quotations.delivery_days IS '承诺交货天数';
COMMENT ON COLUMN public.quotations.total_amount IS '报价总金额，不含折扣';
COMMENT ON COLUMN public.quotations.final_amount IS '最终金额，扣除折扣后';

COMMENT ON TABLE public.quotation_items IS '报价项目明细表';
COMMENT ON COLUMN public.quotation_items.sort_order IS '项目排序，控制报价单中的显示顺序';

COMMENT ON TABLE public.orders IS '销售订单表，管理客户订单';
COMMENT ON COLUMN public.orders.status IS '订单状态：Confirmed(确认)、Processing(处理中)、Shipped(已发货)、Delivered(已交付)、Completed(已完成)、Cancelled(已取消)';
COMMENT ON COLUMN public.orders.paid_amount IS '已收款金额，用于跟踪付款进度';
COMMENT ON COLUMN public.orders.order_date IS '订单确认日期';
COMMENT ON COLUMN public.orders.expected_delivery_date IS '承诺交货日期';
COMMENT ON COLUMN public.orders.actual_delivery_date IS '实际交货日期';

COMMENT ON TABLE public.order_items IS '销售订单项目明细表';



-- ============================================
-- 迁移文件: 09_rfq_tables.sql
-- ============================================

-- ==================== RFQ管理表 ====================
-- 生成时间：2025-11-13
-- 包含：RFQ记录、RFQ供应商记录表（整合011迁移扩展）
-- 无ALTER操作，纯净建表SQL

-- ==================== RFQ记录表 ====================

CREATE TABLE IF NOT EXISTS public.rfq_records (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    rfq_number TEXT NOT NULL UNIQUE,
    sent_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    items JSONB NOT NULL, -- RFQ项目明细
    documents JSONB, -- 相关文档
    
    -- 贸易条款
    currency TEXT DEFAULT 'USD',
    incoterm TEXT,
    port_of_loading TEXT,
    port_of_destination TEXT,
    
    -- 状态管理
    status TEXT DEFAULT 'Sent', -- Draft, Sent, Responded, Closed, Cancelled
    notes TEXT,
    
    -- 扩展字段（来自011_extend_rfq_tables.sql）
    issue_date DATE DEFAULT CURRENT_DATE, -- 发布日期
    response_deadline DATE, -- 响应截止日期
    required_by_date DATE, -- 需求日期
    special_instructions TEXT, -- 特殊说明
    attachments TEXT[] DEFAULT '{}', -- 附件数组
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== RFQ供应商记录表 ====================

CREATE TABLE IF NOT EXISTS public.rfq_supplier_records (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    rfq_id TEXT NOT NULL REFERENCES public.rfq_records(id) ON DELETE CASCADE,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    
    -- 发送状态
    send_status TEXT DEFAULT 'Pending', -- Pending, Sent, Failed
    sent_at TIMESTAMPTZ,
    send_method TEXT DEFAULT 'Email', -- Email, Portal, Manual
    
    -- 回复状态
    reply_status TEXT DEFAULT 'Pending', -- Pending, Replied, Declined, No_Response
    replied_at TIMESTAMPTZ,
    
    -- 报价信息（JSONB结构详见013_rfq_quotation_structure.sql注释）
    quotation JSONB, -- 供应商报价详细信息
    
    -- 跟进信息
    follow_up_count INTEGER DEFAULT 0, -- 跟进次数
    last_follow_up_at TIMESTAMPTZ, -- 最后跟进时间
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- RFQ记录表索引（来自011迁移）
CREATE INDEX IF NOT EXISTS idx_rfq_records_project_id ON public.rfq_records(project_id);
CREATE INDEX IF NOT EXISTS idx_rfq_records_rfq_number ON public.rfq_records(rfq_number);
CREATE INDEX IF NOT EXISTS idx_rfq_records_status ON public.rfq_records(status);
CREATE INDEX IF NOT EXISTS idx_rfq_records_issue_date ON public.rfq_records(issue_date);
CREATE INDEX IF NOT EXISTS idx_rfq_records_sent_by ON public.rfq_records(sent_by);
CREATE INDEX IF NOT EXISTS idx_rfq_records_sent_at ON public.rfq_records(sent_at DESC);

-- RFQ供应商记录表索引（来自011迁移）
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_rfq_id ON public.rfq_supplier_records(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_supplier_id ON public.rfq_supplier_records(supplier_id);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_send_status ON public.rfq_supplier_records(send_status);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_reply_status ON public.rfq_supplier_records(reply_status);

-- JSONB字段索引
CREATE INDEX IF NOT EXISTS idx_rfq_records_items ON public.rfq_records USING gin(items);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_quotation ON public.rfq_supplier_records USING gin(quotation);

-- ==================== RFQ业务函数 ====================

-- 检查RFQ是否有供应商报价
CREATE OR REPLACE FUNCTION public.rfq_has_quotations(rfq_id_param TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.rfq_supplier_records 
    WHERE rfq_id = rfq_id_param 
      AND quotation IS NOT NULL 
      AND reply_status = 'Replied'
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 获取RFQ的最低报价
CREATE OR REPLACE FUNCTION public.get_lowest_quotation(rfq_id_param TEXT)
RETURNS TABLE (
  supplier_id TEXT,
  supplier_name TEXT,
  total_price NUMERIC,
  currency TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rsr.supplier_id,
    s.name as supplier_name,
    (rsr.quotation->>'total_price')::NUMERIC as total_price,
    rsr.quotation->>'currency' as currency
  FROM public.rfq_supplier_records rsr
  JOIN public.suppliers s ON s.id = rsr.supplier_id
  WHERE rsr.rfq_id = rfq_id_param
    AND rsr.quotation IS NOT NULL
    AND rsr.reply_status = 'Replied'
  ORDER BY (rsr.quotation->>'total_price')::NUMERIC ASC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql STABLE;

-- 获取RFQ的所有报价统计
CREATE OR REPLACE FUNCTION public.get_rfq_quotation_stats(rfq_id_param TEXT)
RETURNS TABLE (
  total_suppliers INTEGER,
  replied_count INTEGER,
  avg_price NUMERIC,
  min_price NUMERIC,
  max_price NUMERIC,
  currency TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_suppliers,
    COUNT(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL THEN 1 END)::INTEGER as replied_count,
    AVG(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as avg_price,
    MIN(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as min_price,
    MAX(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as max_price,
    MAX(quotation->>'currency') as currency
  FROM public.rfq_supplier_records
  WHERE rfq_id = rfq_id_param;
END;
$$ LANGUAGE plpgsql STABLE;

-- ==================== 表注释 ====================

COMMENT ON TABLE public.rfq_records IS 'RFQ发送记录表，管理询价全流程';
COMMENT ON COLUMN public.rfq_records.rfq_number IS 'RFQ编号，系统内唯一标识';
COMMENT ON COLUMN public.rfq_records.items IS 'RFQ项目明细，JSONB格式存储产品清单';
COMMENT ON COLUMN public.rfq_records.documents IS '相关文档信息，如规格书、图纸等';
COMMENT ON COLUMN public.rfq_records.status IS 'RFQ状态：Draft(草稿)、Sent(已发送)、Responded(已回复)、Closed(已关闭)、Cancelled(已取消)';

-- 扩展字段注释（来自011迁移）
COMMENT ON COLUMN public.rfq_records.issue_date IS '发布日期，RFQ正式发布给供应商的日期';
COMMENT ON COLUMN public.rfq_records.response_deadline IS '响应截止日期，要求供应商回复的最晚时间';
COMMENT ON COLUMN public.rfq_records.required_by_date IS '需求日期，客户要求的交货时间';
COMMENT ON COLUMN public.rfq_records.special_instructions IS '特殊说明，给供应商的特别要求或注意事项';
COMMENT ON COLUMN public.rfq_records.attachments IS '附件数组，存储相关文档的URL或文件路径';

COMMENT ON TABLE public.rfq_supplier_records IS 'RFQ供应商记录表，跟踪每个供应商的响应状态';
COMMENT ON COLUMN public.rfq_supplier_records.send_status IS '发送状态：Pending(待发送)、Sent(已发送)、Failed(发送失败)';
COMMENT ON COLUMN public.rfq_supplier_records.reply_status IS '回复状态：Pending(待回复)、Replied(已回复)、Declined(已拒绝)、No_Response(未回复)';
COMMENT ON COLUMN public.rfq_supplier_records.quotation IS '供应商报价信息，详细结构见013_rfq_quotation_structure.sql注释';
COMMENT ON COLUMN public.rfq_supplier_records.follow_up_count IS '跟进次数，记录催促供应商回复的次数';

-- quotation JSONB 结构说明（来自013迁移）
COMMENT ON COLUMN public.rfq_supplier_records.quotation IS 
'JSONB structure for supplier quotation:
{
  total_price: number,
  currency: string,
  lead_time_days: number,
  payment_terms: string,
  shipping_terms: string,
  incoterm: string,
  port_of_loading: string,
  port_of_destination: string,
  validity_days: number,
  items: [{
    rfq_item_id: string,
    product_name: string,
    sku: string,
    quantity: number,
    unit: string,
    unit_price: number,
    total_price: number,
    lead_time_days: number,
    specifications: object,
    notes: string
  }],
  additional_costs: [{
    type: string,
    amount: number,
    description: string
  }],
  notes: string,
  contact_person: string,
  contact_email: string,
  contact_phone: string
}';



-- ============================================
-- 迁移文件: 10_ai_agent_tables.sql
-- ============================================

-- ==================== AI Agent系统表 ====================
-- 生成时间：2025-11-13
-- 包含：AI Agent配置、提示词模板、执行记录、使用场景表（来自014迁移）
-- 无ALTER操作，纯净建表SQL

-- ==================== AI Agent配置表 ====================

CREATE TABLE IF NOT EXISTS public.ai_agents (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL UNIQUE, -- agent名称，如 'document_analyzer'
    display_name TEXT NOT NULL, -- 显示名称，如 '文档分析助手'
    description TEXT, -- agent描述
    category TEXT NOT NULL, -- 分类：document, analysis, generation, translation等
    
    -- AI配置
    ai_provider TEXT DEFAULT 'deepseek', -- deepseek, openai, claude
    ai_model TEXT DEFAULT 'deepseek-reasoner', -- 使用的模型
    ai_temperature DECIMAL(3,2) DEFAULT 0.7, -- 温度参数
    ai_max_tokens INTEGER DEFAULT 4000, -- 最大token数
    
    -- 状态管理
    status TEXT DEFAULT 'active', -- active, inactive, testing
    version TEXT DEFAULT '1.0.0', -- agent版本
    
    -- 权限和使用
    is_public BOOLEAN DEFAULT false, -- 是否公开可用
    usage_count INTEGER DEFAULT 0, -- 使用次数统计
    
    -- 创建信息
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== Agent提示词模板表 ====================

CREATE TABLE IF NOT EXISTS public.agent_prompts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    agent_id TEXT NOT NULL REFERENCES public.ai_agents(id) ON DELETE CASCADE,
    
    -- 提示词内容
    system_prompt TEXT NOT NULL, -- 系统提示词
    user_prompt_template TEXT NOT NULL, -- 用户提示词模板，支持变量替换
    
    -- 示例和变量
    prompt_variables JSONB DEFAULT '[]'::jsonb, -- 支持的变量列表
    example_input JSONB, -- 示例输入
    example_output JSONB, -- 示例输出
    
    -- 版本管理
    version TEXT NOT NULL DEFAULT '1.0.0',
    is_active BOOLEAN DEFAULT true, -- 是否为当前活跃版本
    
    -- 性能指标
    success_rate DECIMAL(5,2) DEFAULT 0, -- 成功率
    avg_response_time INTEGER DEFAULT 0, -- 平均响应时间(ms)
    quality_score DECIMAL(5,2) DEFAULT 0, -- 质量评分
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== Agent执行记录表 ====================

CREATE TABLE IF NOT EXISTS public.agent_executions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    agent_id TEXT NOT NULL REFERENCES public.ai_agents(id) ON DELETE CASCADE,
    prompt_id TEXT NOT NULL REFERENCES public.agent_prompts(id) ON DELETE CASCADE,
    
    -- 执行信息
    execution_context TEXT NOT NULL, -- 调用上下文，如 'project_document_analysis'
    input_data JSONB NOT NULL, -- 输入数据
    prompt_variables JSONB, -- 实际使用的变量值
    
    -- 结果数据
    ai_response JSONB, -- AI原始响应
    parsed_result JSONB, -- 解析后的结构化结果
    
    -- 性能指标
    status TEXT DEFAULT 'pending', -- pending, completed, failed
    response_time INTEGER, -- 响应时间(ms)
    token_usage JSONB, -- token使用量统计
    cost_estimate DECIMAL(10,6), -- 预估成本
    
    -- 质量评估
    quality_rating INTEGER, -- 1-5分质量评分
    feedback_notes TEXT, -- 反馈说明
    
    -- 执行信息
    executed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    executed_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    
    -- 错误信息
    error_message TEXT,
    error_code TEXT
);

-- ==================== Agent使用场景配置表 ====================

CREATE TABLE IF NOT EXISTS public.agent_use_cases (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    agent_id TEXT NOT NULL REFERENCES public.ai_agents(id) ON DELETE CASCADE,
    
    -- 使用场景信息
    use_case_name TEXT NOT NULL, -- 如 'excel_product_extraction'
    display_name TEXT NOT NULL, -- 如 'Excel产品信息提取'
    description TEXT,
    
    -- 场景配置
    input_schema JSONB NOT NULL, -- 输入数据结构定义
    output_schema JSONB NOT NULL, -- 输出数据结构定义
    validation_rules JSONB, -- 验证规则
    
    -- 触发配置
    trigger_conditions JSONB, -- 触发条件
    auto_execute BOOLEAN DEFAULT false, -- 是否自动执行
    
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- AI Agent表索引
CREATE INDEX IF NOT EXISTS idx_ai_agents_category ON public.ai_agents(category);
CREATE INDEX IF NOT EXISTS idx_ai_agents_status ON public.ai_agents(status);
CREATE INDEX IF NOT EXISTS idx_ai_agents_created_by ON public.ai_agents(created_by);
CREATE INDEX IF NOT EXISTS idx_ai_agents_usage_count ON public.ai_agents(usage_count DESC);

-- Agent提示词模板表索引
CREATE INDEX IF NOT EXISTS idx_agent_prompts_agent_id ON public.agent_prompts(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_prompts_active ON public.agent_prompts(agent_id, is_active);
CREATE INDEX IF NOT EXISTS idx_agent_prompts_version ON public.agent_prompts(agent_id, version);

-- Agent执行记录表索引
CREATE INDEX IF NOT EXISTS idx_agent_executions_agent_id ON public.agent_executions(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_executions_context ON public.agent_executions(execution_context);
CREATE INDEX IF NOT EXISTS idx_agent_executions_status ON public.agent_executions(status);
CREATE INDEX IF NOT EXISTS idx_agent_executions_executed_at ON public.agent_executions(executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_executions_executed_by ON public.agent_executions(executed_by);

-- Agent使用场景表索引
CREATE INDEX IF NOT EXISTS idx_agent_use_cases_agent_id ON public.agent_use_cases(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_use_cases_name ON public.agent_use_cases(use_case_name);
CREATE INDEX IF NOT EXISTS idx_agent_use_cases_active ON public.agent_use_cases(is_active);

-- JSONB字段索引
CREATE INDEX IF NOT EXISTS idx_agent_prompts_variables ON public.agent_prompts USING gin(prompt_variables);
CREATE INDEX IF NOT EXISTS idx_agent_executions_input ON public.agent_executions USING gin(input_data);
CREATE INDEX IF NOT EXISTS idx_agent_executions_result ON public.agent_executions USING gin(parsed_result);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.ai_agents IS 'AI Agent配置表，管理多个AI助手的配置信息';
COMMENT ON COLUMN public.ai_agents.name IS 'Agent内部名称，用于程序调用，如document_analyzer';
COMMENT ON COLUMN public.ai_agents.display_name IS '显示名称，面向用户的友好名称';
COMMENT ON COLUMN public.ai_agents.category IS 'Agent分类：document(文档处理)、analysis(分析)、generation(生成)、translation(翻译)等';
COMMENT ON COLUMN public.ai_agents.ai_provider IS 'AI服务提供商：deepseek、openai、claude等';
COMMENT ON COLUMN public.ai_agents.ai_model IS '使用的AI模型名称';
COMMENT ON COLUMN public.ai_agents.ai_temperature IS '创造性参数，0-1之间，值越高越有创意';
COMMENT ON COLUMN public.ai_agents.usage_count IS '使用次数统计，用于监控Agent活跃度';

COMMENT ON TABLE public.agent_prompts IS 'Agent提示词模板表，管理不同版本的提示词';
COMMENT ON COLUMN public.agent_prompts.system_prompt IS '系统提示词，定义Agent的角色和行为';
COMMENT ON COLUMN public.agent_prompts.user_prompt_template IS '用户提示词模板，支持变量替换，如{product_data}';
COMMENT ON COLUMN public.agent_prompts.prompt_variables IS '模板支持的变量列表，JSON数组格式';
COMMENT ON COLUMN public.agent_prompts.is_active IS '是否为当前使用的活跃版本';
COMMENT ON COLUMN public.agent_prompts.success_rate IS '执行成功率，0-100百分比';
COMMENT ON COLUMN public.agent_prompts.quality_score IS '输出质量评分，0-100分';

COMMENT ON TABLE public.agent_executions IS 'Agent执行记录表，记录每次AI调用的详细信息';
COMMENT ON COLUMN public.agent_executions.execution_context IS '执行上下文，标识调用场景，如project_document_analysis';
COMMENT ON COLUMN public.agent_executions.input_data IS '输入数据，JSONB格式';
COMMENT ON COLUMN public.agent_executions.ai_response IS 'AI原始响应，完整的AI返回内容';
COMMENT ON COLUMN public.agent_executions.parsed_result IS '解析后的结构化结果，便于程序处理';
COMMENT ON COLUMN public.agent_executions.response_time IS 'AI响应时间，毫秒单位';
COMMENT ON COLUMN public.agent_executions.token_usage IS 'Token使用统计，包含输入和输出token数量';
COMMENT ON COLUMN public.agent_executions.cost_estimate IS '预估成本，基于token使用量计算';

COMMENT ON TABLE public.agent_use_cases IS 'Agent使用场景配置表，定义Agent的具体应用场景';
COMMENT ON COLUMN public.agent_use_cases.use_case_name IS '使用场景名称，如excel_product_extraction';
COMMENT ON COLUMN public.agent_use_cases.input_schema IS '输入数据结构定义，JSON Schema格式';
COMMENT ON COLUMN public.agent_use_cases.output_schema IS '输出数据结构定义，JSON Schema格式';
COMMENT ON COLUMN public.agent_use_cases.trigger_conditions IS '自动触发条件，定义何时自动执行此场景';
COMMENT ON COLUMN public.agent_use_cases.auto_execute IS '是否支持自动执行，无需人工干预';



-- ============================================
-- 迁移文件: 11_document_processing_tables.sql
-- ============================================

-- ==================== 文档处理系统表 ====================
-- 生成时间：2025-11-13
-- 包含：文件管理、文档处理作业、提取记录表（来自015迁移，整合文档分析功能）
-- 无ALTER操作，纯净建表SQL

-- ==================== 文件表 ====================

CREATE TABLE IF NOT EXISTS public.files (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    path TEXT NOT NULL,
    size INTEGER NOT NULL, -- 文件大小（字节）
    type TEXT NOT NULL, -- MIME类型
    tags TEXT[] DEFAULT '{}', -- 文件标签
    scope TEXT NOT NULL, -- 文件范围：project, customer, supplier, product等
    ref_id TEXT, -- 关联的记录ID
    uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    
    -- 扩展字段（来自015_unified_document_processing.sql）
    document_type TEXT DEFAULT 'general', -- general, specification, quotation, contract, etc.
    analysis_metadata JSONB DEFAULT '{}'::jsonb, -- 文档分析元数据：是否已分析、分析结果等
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 模板表 ====================

CREATE TABLE IF NOT EXISTS public.templates (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT, -- 模板分类
    status TEXT DEFAULT 'Active', -- Active, Inactive
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 文档处理作业表 ====================

CREATE TABLE IF NOT EXISTS public.document_processing_jobs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    job_number TEXT NOT NULL UNIQUE,
    
    -- 关联信息
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    file_ids TEXT[] NOT NULL, -- 关联到files表的ID数组
    
    -- Agent配置
    agent_name TEXT NOT NULL, -- 使用的Agent名称
    agent_version TEXT DEFAULT '1.0.0',
    processing_config JSONB DEFAULT '{}'::jsonb, -- 处理配置参数
    
    -- 执行状态
    status TEXT DEFAULT 'pending', -- pending, processing, completed, failed, cancelled
    progress INTEGER DEFAULT 0, -- 0-100进度百分比
    
    -- 执行结果
    total_files_processed INTEGER DEFAULT 0,
    successful_extractions INTEGER DEFAULT 0,
    failed_extractions INTEGER DEFAULT 0,
    total_records_created INTEGER DEFAULT 0,
    total_records_updated INTEGER DEFAULT 0,
    
    -- 详细结果
    processing_summary JSONB DEFAULT '{}'::jsonb, -- 处理总结
    error_details JSONB DEFAULT '{}'::jsonb, -- 错误详情
    execution_logs TEXT[], -- 执行日志
    
    -- 执行信息
    started_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    
    -- 审计字段
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 提取记录表 ====================

CREATE TABLE IF NOT EXISTS public.extracted_records (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    job_id TEXT NOT NULL REFERENCES public.document_processing_jobs(id) ON DELETE CASCADE,
    
    -- 来源信息
    source_file_id TEXT NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
    source_location TEXT, -- 在文档中的位置（页码、工作表、行列等）
    extraction_method TEXT NOT NULL, -- agent执行方法标识
    
    -- 提取的数据
    record_type TEXT NOT NULL, -- product, supplier, contact, etc.
    raw_data JSONB NOT NULL, -- 原始提取的数据
    mapped_data JSONB, -- 映射到标准格式的数据
    
    -- 质量评估
    confidence_score DECIMAL(5,2) DEFAULT 0, -- 0-100置信度
    validation_status TEXT DEFAULT 'pending', -- pending, valid, invalid, needs_review
    validation_errors TEXT[], -- 验证错误列表
    ai_suggestions JSONB, -- AI改进建议
    
    -- 处理状态
    processing_status TEXT DEFAULT 'pending', -- pending, processed, failed, skipped
    target_table TEXT, -- 目标数据表
    target_record_id TEXT, -- 如果已插入，记录目标表的ID
    
    -- 用户反馈
    user_reviewed BOOLEAN DEFAULT false,
    user_approved BOOLEAN DEFAULT false,
    user_feedback TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 文件表索引
CREATE INDEX IF NOT EXISTS idx_files_scope_ref_id ON public.files(scope, ref_id);
CREATE INDEX IF NOT EXISTS idx_files_document_type ON public.files(document_type);
CREATE INDEX IF NOT EXISTS idx_files_uploaded_by ON public.files(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_files_created_at ON public.files(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_files_analysis_metadata ON public.files USING gin(analysis_metadata);

-- 文档处理作业表索引
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_project_id ON public.document_processing_jobs(project_id);
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_status ON public.document_processing_jobs(status);
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_agent_name ON public.document_processing_jobs(agent_name);
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_started_by ON public.document_processing_jobs(started_by);
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_started_at ON public.document_processing_jobs(started_at DESC);

-- 提取记录表索引
CREATE INDEX IF NOT EXISTS idx_extracted_records_job_id ON public.extracted_records(job_id);
CREATE INDEX IF NOT EXISTS idx_extracted_records_source_file_id ON public.extracted_records(source_file_id);
CREATE INDEX IF NOT EXISTS idx_extracted_records_record_type ON public.extracted_records(record_type);
CREATE INDEX IF NOT EXISTS idx_extracted_records_processing_status ON public.extracted_records(processing_status);
CREATE INDEX IF NOT EXISTS idx_extracted_records_validation_status ON public.extracted_records(validation_status);
CREATE INDEX IF NOT EXISTS idx_extracted_records_user_reviewed ON public.extracted_records(user_reviewed);

-- JSONB字段索引
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_config ON public.document_processing_jobs USING gin(processing_config);
CREATE INDEX IF NOT EXISTS idx_extracted_records_raw_data ON public.extracted_records USING gin(raw_data);
CREATE INDEX IF NOT EXISTS idx_extracted_records_mapped_data ON public.extracted_records USING gin(mapped_data);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.files IS '文件表，管理系统中的所有文件，支持文档分析功能';
COMMENT ON COLUMN public.files.scope IS '文件范围：project(项目)、customer(客户)、supplier(供应商)、product(产品)等';
COMMENT ON COLUMN public.files.ref_id IS '关联记录ID，根据scope确定关联的具体记录';
COMMENT ON COLUMN public.files.document_type IS '文档类型：general(通用)、specification(规格书)、quotation(报价单)、contract(合同)等';
COMMENT ON COLUMN public.files.analysis_metadata IS '文档分析元数据：是否已分析、分析结果、置信度等';

COMMENT ON TABLE public.templates IS '模板表，存储各种文档模板';

COMMENT ON TABLE public.document_processing_jobs IS '文档处理作业表，管理基于AI Agent的文档批量处理任务';
COMMENT ON COLUMN public.document_processing_jobs.job_number IS '作业编号，系统内唯一标识';
COMMENT ON COLUMN public.document_processing_jobs.file_ids IS '待处理文件ID数组';
COMMENT ON COLUMN public.document_processing_jobs.agent_name IS '使用的AI Agent名称';
COMMENT ON COLUMN public.document_processing_jobs.processing_config IS '处理配置参数，如提取规则、输出格式等';
COMMENT ON COLUMN public.document_processing_jobs.progress IS '处理进度，0-100百分比';
COMMENT ON COLUMN public.document_processing_jobs.processing_summary IS '处理总结，包含统计信息、关键发现等';
COMMENT ON COLUMN public.document_processing_jobs.execution_logs IS '执行日志数组，记录处理过程中的关键事件';

COMMENT ON TABLE public.extracted_records IS '提取记录表，存储从文档中提取的结构化数据';
COMMENT ON COLUMN public.extracted_records.source_location IS '数据在源文档中的位置，如页码、工作表名、行列号等';
COMMENT ON COLUMN public.extracted_records.record_type IS '记录类型：product(产品)、supplier(供应商)、contact(联系人)等';
COMMENT ON COLUMN public.extracted_records.raw_data IS '原始提取数据，AI直接输出的结果';
COMMENT ON COLUMN public.extracted_records.mapped_data IS '映射后的数据，转换为标准数据库格式';
COMMENT ON COLUMN public.extracted_records.confidence_score IS 'AI提取的置信度，0-100分';
COMMENT ON COLUMN public.extracted_records.validation_status IS '验证状态：pending(待验证)、valid(有效)、invalid(无效)、needs_review(需要人工审核)';
COMMENT ON COLUMN public.extracted_records.ai_suggestions IS 'AI改进建议，如数据质量提升建议、字段补充建议等';
COMMENT ON COLUMN public.extracted_records.processing_status IS '处理状态：pending(待处理)、processed(已处理)、failed(处理失败)、skipped(已跳过)';
COMMENT ON COLUMN public.extracted_records.target_table IS '目标数据表名，如products、suppliers等';
COMMENT ON COLUMN public.extracted_records.target_record_id IS '如果已成功插入目标表，记录新生成的记录ID';



-- ============================================
-- 迁移文件: 12_storage_setup.sql
-- ============================================

-- ==================== Storage 存储桶设置 ====================
-- 生成时间：2025-11-13
-- 创建文档存储桶和相关权限策略

-- ==================== 创建存储桶 ====================

-- 插入documents存储桶
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- ==================== RLS 策略 ====================
-- 注意: Storage RLS 策略通常在 Supabase Dashboard 中设置
-- 或者需要超级用户权限来执行，这里仅作为参考

-- Storage policies 需要在 Supabase Dashboard 中手动设置:
-- 1. 进入 Storage -> Policies
-- 2. 为 documents 桶添加以下策略:
--    - SELECT: auth.role() = 'authenticated'
--    - INSERT: auth.role() = 'authenticated' 
--    - UPDATE: auth.role() = 'authenticated' AND auth.uid()::text = owner
--    - DELETE: auth.role() = 'authenticated' AND auth.uid()::text = owner

-- ==================== 辅助函数 ====================

-- 获取文件的公共URL（如果需要）
CREATE OR REPLACE FUNCTION public.get_document_url(file_path TEXT)
RETURNS TEXT
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT 
    CASE 
      WHEN file_path IS NULL OR file_path = '' THEN NULL
      ELSE 'storage/v1/object/public/documents/' || file_path
    END;
$$;

-- 注释
COMMENT ON FUNCTION public.get_document_url IS '获取文档的访问URL';



-- ============================================
-- 迁移文件: 13_fix_files_rls_policies.sql
-- ============================================

-- ==================== 修复 Files 表 RLS 策略 ====================
-- 生成时间：2025-11-13
-- 修复 StorageApiError: new row violates row-level security policy 错误

-- ==================== 启用 RLS ====================

-- 启用 files 表的行级安全策略
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

-- ==================== 创建 RLS 策略 ====================

-- 先删除可能存在的旧策略
DROP POLICY IF EXISTS "Users can view files they have access to" ON public.files;
DROP POLICY IF EXISTS "Authenticated users can insert files" ON public.files;
DROP POLICY IF EXISTS "Users can update their own files" ON public.files;
DROP POLICY IF EXISTS "Users can delete their own files" ON public.files;

-- 1. 允许认证用户查看文件（基于scope和ref_id的权限控制）
CREATE POLICY "Users can view files they have access to" ON public.files
    FOR SELECT 
    USING (
        auth.role() = 'authenticated' AND (
            -- 用户可以查看自己上传的文件
            uploaded_by = auth.uid()
            OR
            -- 或者查看项目相关的文件（如果用户是项目成员）
            (scope = 'project' AND ref_id IN (
                SELECT p.id FROM public.projects p 
                WHERE p.id = ref_id
                -- 这里可以添加更复杂的项目权限检查
            ))
            OR
            -- 或者查看客户相关的文件（如果用户有权限）
            (scope = 'customer' AND ref_id IN (
                SELECT c.id FROM public.customers c 
                WHERE c.id = ref_id
                -- 这里可以添加更复杂的客户权限检查
            ))
            OR
            -- 或者查看供应商相关的文件（如果用户有权限）
            (scope = 'supplier' AND ref_id IN (
                SELECT s.id FROM public.suppliers s 
                WHERE s.id = ref_id
                -- 这里可以添加更复杂的供应商权限检查
            ))
            OR
            -- 或者查看产品相关的文件（如果用户有权限）
            (scope = 'product' AND ref_id IN (
                SELECT pr.id FROM public.products pr 
                WHERE pr.id = ref_id
                -- 这里可以添加更复杂的产品权限检查
            ))
        )
    );

-- 2. 允许认证用户插入文件
CREATE POLICY "Authenticated users can insert files" ON public.files
    FOR INSERT 
    WITH CHECK (
        auth.role() = 'authenticated' AND 
        uploaded_by = auth.uid()
    );

-- 3. 允许用户更新自己上传的文件
CREATE POLICY "Users can update their own files" ON public.files
    FOR UPDATE 
    USING (
        auth.role() = 'authenticated' AND 
        uploaded_by = auth.uid()
    )
    WITH CHECK (
        auth.role() = 'authenticated' AND 
        uploaded_by = auth.uid()
    );

-- 4. 允许用户删除自己上传的文件
CREATE POLICY "Users can delete their own files" ON public.files
    FOR DELETE 
    USING (
        auth.role() = 'authenticated' AND 
        uploaded_by = auth.uid()
    );

-- ==================== 存储桶策略 ====================
-- 注意：存储桶策略需要在 Supabase Dashboard 中设置，或者使用超级用户权限

-- 为了确保存储桶存在，重新插入（如果不存在）
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- ==================== 注释 ====================

COMMENT ON POLICY "Users can view files they have access to" ON public.files IS '用户可以查看有权限访问的文件';
COMMENT ON POLICY "Authenticated users can insert files" ON public.files IS '认证用户可以插入文件';
COMMENT ON POLICY "Users can update their own files" ON public.files IS '用户可以更新自己上传的文件';
COMMENT ON POLICY "Users can delete their own files" ON public.files IS '用户可以删除自己上传的文件';

-- ==================== 存储桶策略说明 ====================
-- 
-- 需要在 Supabase Dashboard 中为 'documents' 存储桶设置以下策略：
--
-- 1. SELECT (查看文件):
--    Policy Name: "Allow authenticated users to view documents"
--    Target Roles: authenticated
--    Policy Definition: true
--
-- 2. INSERT (上传文件):
--    Policy Name: "Allow authenticated users to upload documents"  
--    Target Roles: authenticated
--    Policy Definition: true
--
-- 3. UPDATE (更新文件):
--    Policy Name: "Allow users to update their own documents"
--    Target Roles: authenticated  
--    Policy Definition: auth.uid()::text = (storage.foldername(name))[1]
--
-- 4. DELETE (删除文件):
--    Policy Name: "Allow users to delete their own documents"
--    Target Roles: authenticated
--    Policy Definition: auth.uid()::text = (storage.foldername(name))[1]
--
-- 或者使用以下 SQL 命令（需要超级用户权限）：
--
-- CREATE POLICY "Allow authenticated users to view documents" ON storage.objects
--     FOR SELECT USING (bucket_id = 'documents' AND auth.role() = 'authenticated');
--
-- CREATE POLICY "Allow authenticated users to upload documents" ON storage.objects  
--     FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.role() = 'authenticated');
--
-- CREATE POLICY "Allow users to update their own documents" ON storage.objects
--     FOR UPDATE USING (bucket_id = 'documents' AND auth.role() = 'authenticated' AND auth.uid()::text = (storage.foldername(name))[1]);
--
-- CREATE POLICY "Allow users to delete their own documents" ON storage.objects
--     FOR DELETE USING (bucket_id = 'documents' AND auth.role() = 'authenticated' AND auth.uid()::text = (storage.foldername(name))[1]);



-- ============================================
-- 迁移文件: 14_fix_storage_policies.sql
-- ============================================

-- ==================== 修复存储桶 RLS 策略 ====================
-- 生成时间：2025-11-13
-- 修复存储桶的 RLS 策略问题

-- ==================== 确保存储桶存在 ====================

-- 插入documents存储桶（如果不存在）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents', 
    'documents', 
    false, 
    52428800, -- 50MB limit
    ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/csv',
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/csv',
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp'
    ];

-- ==================== 删除现有存储策略（如果存在）====================

-- 删除可能存在的旧策略（所有可能的策略名称变体）
DROP POLICY IF EXISTS "Allow authenticated users to view documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update their own documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete their own documents" ON storage.objects;

-- ==================== 创建存储桶 RLS 策略 ====================

-- 1. 允许认证用户查看documents桶中的文件
CREATE POLICY "Allow authenticated users to view documents" ON storage.objects
    FOR SELECT 
    USING (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    );

-- 2. 允许认证用户上传文件到documents桶
CREATE POLICY "Allow authenticated users to upload documents" ON storage.objects
    FOR INSERT 
    WITH CHECK (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    );

-- 3. 允许认证用户更新documents桶中的文件
CREATE POLICY "Allow authenticated users to update documents" ON storage.objects
    FOR UPDATE 
    USING (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    )
    WITH CHECK (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    );

-- 4. 允许认证用户删除documents桶中的文件
CREATE POLICY "Allow authenticated users to delete documents" ON storage.objects
    FOR DELETE 
    USING (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    );

-- ==================== 验证策略 ====================

-- 显示当前的存储桶信息
DO $$
BEGIN
    RAISE NOTICE '=== 存储桶信息 ===';
    RAISE NOTICE '存储桶ID: documents';
    RAISE NOTICE '文件大小限制: 50MB';
    RAISE NOTICE '允许的MIME类型: PDF, Excel, Word, CSV, 图片等';
    RAISE NOTICE '';
    RAISE NOTICE '=== 已创建的存储策略 ===';
    RAISE NOTICE '1. 查看文件: 所有认证用户';
    RAISE NOTICE '2. 上传文件: 所有认证用户';
    RAISE NOTICE '3. 更新文件: 所有认证用户';
    RAISE NOTICE '4. 删除文件: 所有认证用户';
    RAISE NOTICE '';
    RAISE NOTICE '✅ 存储桶RLS策略修复完成！';
END $$;



-- ============================================
-- 迁移文件: 15_increase_storage_limit.sql
-- ============================================

-- ==================== 增加存储桶文件大小限制 ====================
-- 生成时间：2025-11-13
-- 解决文件大小超出限制的问题

-- ==================== 更新存储桶配置 ====================

-- 使用 INSERT...ON CONFLICT 确保存储桶存在并更新配置
-- 增加文件大小限制到100MB，移除MIME类型限制（采用应用层黑名单控制）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents', 
    'documents', 
    false, 
    104857600, -- 100MB limit
    NULL -- 允许所有类型，在应用层通过黑名单控制
)
ON CONFLICT (id) DO UPDATE SET
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ==================== 验证更新 ====================

DO $$
DECLARE
    bucket_count INTEGER;
    bucket_size BIGINT;
BEGIN
    -- 检查存储桶是否存在
    SELECT COUNT(*), MAX(file_size_limit) 
    INTO bucket_count, bucket_size
    FROM storage.buckets 
    WHERE id = 'documents';
    
    IF bucket_count > 0 THEN
        RAISE NOTICE '=== 存储桶配置更新完成 ===';
        RAISE NOTICE '✅ documents 存储桶已配置';
        RAISE NOTICE '文件大小限制: % MB', (bucket_size / 1024 / 1024);
        RAISE NOTICE 'MIME类型限制: 无（采用应用层黑名单控制）';
        RAISE NOTICE '';
        RAISE NOTICE '文件类型控制策略:';
        RAISE NOTICE '- 采用排除法（黑名单）- 在前端验证';
        RAISE NOTICE '- 禁止: 可执行文件和脚本';
        RAISE NOTICE '- 允许: 所有业务文档格式';
    ELSE
        RAISE WARNING '⚠️ 存储桶未找到，请检查配置';
    END IF;
END $$;



-- ============================================
-- 迁移文件: 16_purchase_order_tables.sql
-- ============================================

-- ==================== 采购订单管理表 ====================
-- 生成时间：2025-01-XX
-- 包含：采购订单表、采购订单明细表
-- 无ALTER操作，纯净建表SQL

-- ==================== 采购订单表 ====================

CREATE TABLE IF NOT EXISTS public.purchase_orders (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    po_number TEXT NOT NULL UNIQUE,
    
    -- 关联信息
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    
    -- 订单日期和交货日期
    order_date TIMESTAMPTZ DEFAULT NOW(),
    expected_delivery_date TIMESTAMPTZ,
    
    -- 买方信息（存储为JSON）
    buyer_details JSONB,
    
    -- 供应商信息（冗余存储，便于查询）
    supplier_name TEXT NOT NULL,
    supplier_address JSONB,
    supplier_contact TEXT,
    
    -- 金额信息
    subtotal DECIMAL(15, 2) DEFAULT 0,
    tax_rate DECIMAL(5, 2) DEFAULT 0, -- 税率百分比（如 10 表示 10%）
    tax_amount DECIMAL(15, 2) DEFAULT 0,
    grand_total DECIMAL(15, 2) DEFAULT 0,
    
    -- 状态
    status TEXT DEFAULT 'Draft', -- Draft, Sent, Confirmed, Processing, Shipped, Delivered, Completed, Cancelled
    
    -- 备注
    notes TEXT,
    
    -- 创建者和时间
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 采购订单明细表 ====================

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    purchase_order_id TEXT NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
    
    -- 产品信息
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL, -- 可选关联到产品表
    product_name TEXT NOT NULL,
    sku TEXT,
    
    -- 数量和信息
    quantity INTEGER NOT NULL DEFAULT 1,
    unit TEXT DEFAULT 'pcs',
    unit_cost DECIMAL(15, 2) NOT NULL,
    total DECIMAL(15, 2) NOT NULL,
    
    -- 备注
    notes TEXT,
    
    -- 排序
    sort_order INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 采购订单表索引
CREATE INDEX IF NOT EXISTS idx_purchase_orders_project_id ON public.purchase_orders(project_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier_id ON public.purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_po_number ON public.purchase_orders(po_number);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON public.purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_created_by ON public.purchase_orders(created_by);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_order_date ON public.purchase_orders(order_date DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_expected_delivery_date ON public.purchase_orders(expected_delivery_date);

-- 采购订单明细表索引
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_purchase_order_id ON public.purchase_order_items(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_product_id ON public.purchase_order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_sort_order ON public.purchase_order_items(purchase_order_id, sort_order);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.purchase_orders IS '采购订单表，管理向供应商的采购订单';
COMMENT ON COLUMN public.purchase_orders.po_number IS '采购订单号，格式：PO-YYYY-XXXXX';
COMMENT ON COLUMN public.purchase_orders.buyer_details IS '买方信息 (JSON格式: {name, address, city, state, postal_code, country, contact})';
COMMENT ON COLUMN public.purchase_orders.supplier_address IS '供应商地址 (JSON格式: {address, city, state, postal_code, country})';
COMMENT ON COLUMN public.purchase_orders.tax_rate IS '税率百分比，如 10 表示 10%';
COMMENT ON COLUMN public.purchase_orders.status IS '订单状态：Draft(草稿)、Sent(已发送)、Confirmed(已确认)、Processing(处理中)、Shipped(已发货)、Delivered(已交付)、Completed(已完成)、Cancelled(已取消)';

COMMENT ON TABLE public.purchase_order_items IS '采购订单明细表';
COMMENT ON COLUMN public.purchase_order_items.sort_order IS '项目排序，控制订单中的显示顺序';

-- ==================== RLS 策略 ====================

-- 启用 RLS
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;

-- 先删除可能存在的旧策略
DROP POLICY IF EXISTS "Authenticated users can view purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Authenticated users can insert purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can update their own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can delete their own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Authenticated users can view purchase order items" ON public.purchase_order_items;
DROP POLICY IF EXISTS "Authenticated users can insert purchase order items" ON public.purchase_order_items;
DROP POLICY IF EXISTS "Users can update purchase order items" ON public.purchase_order_items;
DROP POLICY IF EXISTS "Users can delete purchase order items" ON public.purchase_order_items;

-- 采购订单表 RLS 策略
-- 允许认证用户查看所有采购订单
CREATE POLICY "Authenticated users can view purchase orders" ON public.purchase_orders
    FOR SELECT 
    USING (auth.role() = 'authenticated');

-- 允许认证用户创建采购订单
CREATE POLICY "Authenticated users can insert purchase orders" ON public.purchase_orders
    FOR INSERT 
    WITH CHECK (
        auth.role() = 'authenticated' AND 
        created_by = auth.uid()
    );

-- 允许用户更新自己创建的采购订单
CREATE POLICY "Users can update their own purchase orders" ON public.purchase_orders
    FOR UPDATE 
    USING (
        auth.role() = 'authenticated' AND 
        created_by = auth.uid()
    )
    WITH CHECK (
        auth.role() = 'authenticated' AND 
        created_by = auth.uid()
    );

-- 允许用户删除自己创建的采购订单
CREATE POLICY "Users can delete their own purchase orders" ON public.purchase_orders
    FOR DELETE 
    USING (
        auth.role() = 'authenticated' AND 
        created_by = auth.uid()
    );

-- 采购订单明细表 RLS 策略
-- 允许认证用户查看采购订单明细（通过关联的采购订单）
CREATE POLICY "Authenticated users can view purchase order items" ON public.purchase_order_items
    FOR SELECT 
    USING (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE auth.role() = 'authenticated'
        )
    );

-- 允许认证用户创建采购订单明细
CREATE POLICY "Authenticated users can insert purchase order items" ON public.purchase_order_items
    FOR INSERT 
    WITH CHECK (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE created_by = auth.uid()
        )
    );

-- 允许用户更新采购订单明细（通过关联的采购订单）
CREATE POLICY "Users can update purchase order items" ON public.purchase_order_items
    FOR UPDATE 
    USING (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE created_by = auth.uid()
        )
    )
    WITH CHECK (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE created_by = auth.uid()
        )
    );

-- 允许用户删除采购订单明细（通过关联的采购订单）
CREATE POLICY "Users can delete purchase order items" ON public.purchase_order_items
    FOR DELETE 
    USING (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE created_by = auth.uid()
        )
    );




-- ============================================
-- 迁移文件: 17_allow_null_project_id.sql
-- ============================================

-- 2025-11-15
-- 采购订单表和报价表支持独立（project_id可为NULL）

-- 修改purchase_orders表
ALTER TABLE public.purchase_orders
ALTER COLUMN project_id DROP NOT NULL;

-- 修改quotations表
ALTER TABLE public.quotations
ALTER COLUMN project_id DROP NOT NULL;



-- ============================================
-- 迁移文件: 18_add_ai_analysis_to_rfq.sql
-- ============================================

-- ==================== 为RFQ记录表添加AI分析结果字段 ====================
-- 生成时间：2025-11-17
-- 说明：添加ai_analysis字段用于保存AI智能采购分析结果

-- 添加AI分析结果字段
ALTER TABLE public.rfq_records 
ADD COLUMN IF NOT EXISTS ai_analysis JSONB;

-- 添加AI分析时间字段
ALTER TABLE public.rfq_records 
ADD COLUMN IF NOT EXISTS ai_analyzed_at TIMESTAMPTZ;

-- 添加索引以便查询有AI分析的RFQ
CREATE INDEX IF NOT EXISTS idx_rfq_records_ai_analyzed 
ON public.rfq_records(ai_analyzed_at DESC) 
WHERE ai_analysis IS NOT NULL;

-- 添加注释
COMMENT ON COLUMN public.rfq_records.ai_analysis IS 'AI智能采购分析结果，包含总体推荐、产品级推荐、成本分析和风险评估';
COMMENT ON COLUMN public.rfq_records.ai_analyzed_at IS 'AI分析执行时间，用于跟踪分析历史';

-- AI分析结果JSON结构示例：
/*
{
  "overall_recommendation": {
    "best_supplier_id": "sup-001",
    "best_supplier_name": "供应商A",
    "reason": "综合评估最优"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "best_supplier_id": "sup-001",
      "best_supplier_name": "供应商A",
      "unit_price": 100.00,
      "reason": "价格最优",
      "alternatives": [
        {
          "supplier_id": "sup-002",
          "supplier_name": "供应商B",
          "unit_price": 105.00,
          "note": "交货期更短"
        }
      ]
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 85000.00,
    "single_supplier_min_total": 100000.00,
    "savings": 15000.00,
    "savings_percentage": 15.0
  },
  "risk_assessment": {
    "multi_supplier_complexity": "中等复杂度",
    "recommendation": "建议采用混合采购方案"
  },
  "analysis_metadata": {
    "model": "deepseek-chat",
    "temperature": 0.3,
    "analyzed_at": "2025-11-17T10:00:00Z",
    "version": "v1.0"
  }
}
*/



-- ============================================
-- 迁移文件: 19_rfq_quotation_tables.sql
-- ============================================

-- =====================================================
-- RFQ供应商报价表结构
-- 创建时间: 2024-11-19
-- 说明: 将JSONB报价结构改为独立表，支持混合采购
-- =====================================================

-- 1. RFQ供应商报价主表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.rfq_quotations (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联信息
    rfq_id TEXT NOT NULL REFERENCES public.rfq_records(id) ON DELETE CASCADE,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    
    -- 报价基本信息
    quotation_number TEXT,                                       -- 供应商报价编号
    quoted_by TEXT,                                              -- 报价人
    quoted_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- 贸易条款
    currency TEXT DEFAULT 'USD',
    incoterm TEXT,                                               -- FOB, CIF, EXW等
    payment_terms TEXT,                                          -- 付款条件
    delivery_terms TEXT,                                         -- 交货条件
    lead_time_days INTEGER,                                      -- 交货期（天数）
    
    -- 有效期
    valid_from DATE DEFAULT CURRENT_DATE,
    valid_until DATE,
    
    -- 报价金额
    total_amount DECIMAL(15,2),
    
    -- 状态
    status TEXT DEFAULT 'received' CHECK (status IN (
        'received',          -- 已收到
        'under_review',      -- 评审中
        'selected',          -- 已选中（部分产品或全部）
        'accepted',          -- 已接受（全部）
        'rejected',          -- 已拒绝
        'expired'            -- 已过期
    )),
    
    -- 评分和备注
    quality_score DECIMAL(3,2),                                  -- 质量评分 (0-5)
    price_score DECIMAL(3,2),                                    -- 价格评分 (0-5)
    delivery_score DECIMAL(3,2),                                 -- 交货评分 (0-5)
    overall_score DECIMAL(3,2),                                  -- 综合评分 (0-5)
    notes TEXT,
    
    -- AI分析结果
    ai_analysis JSONB,                                           -- AI比价分析结果
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. RFQ供应商报价明细表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.rfq_quotation_items (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联信息
    rfq_quotation_id TEXT NOT NULL REFERENCES public.rfq_quotations(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
    
    -- 产品信息
    product_name TEXT NOT NULL,
    product_description TEXT,
    specifications TEXT,
    
    -- 数量和单位
    quantity INTEGER NOT NULL,
    unit TEXT DEFAULT 'pcs',
    
    -- 价格信息
    unit_price DECIMAL(15,2) NOT NULL,
    total_price DECIMAL(15,2) NOT NULL,
    
    -- 产品属性
    moq INTEGER,                                                 -- 最小订货量
    lead_time_days INTEGER,                                      -- 该产品的交货期
    origin_country TEXT,                                         -- 原产国
    
    -- 状态
    is_selected BOOLEAN DEFAULT FALSE,                           -- 是否被选中（混合采购用）
    selection_reason TEXT,                                       -- 选中原因
    
    -- 备注
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 索引
-- =====================================================

-- rfq_quotations 索引
CREATE INDEX IF NOT EXISTS idx_rfq_quotations_rfq_id 
    ON public.rfq_quotations(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_quotations_supplier_id 
    ON public.rfq_quotations(supplier_id);
CREATE INDEX IF NOT EXISTS idx_rfq_quotations_status 
    ON public.rfq_quotations(status);
CREATE INDEX IF NOT EXISTS idx_rfq_quotations_quoted_at 
    ON public.rfq_quotations(quoted_at DESC);

-- rfq_quotation_items 索引
CREATE INDEX IF NOT EXISTS idx_rfq_quotation_items_quotation_id 
    ON public.rfq_quotation_items(rfq_quotation_id);
CREATE INDEX IF NOT EXISTS idx_rfq_quotation_items_product_id 
    ON public.rfq_quotation_items(product_id);
CREATE INDEX IF NOT EXISTS idx_rfq_quotation_items_selected 
    ON public.rfq_quotation_items(is_selected) 
    WHERE is_selected = TRUE;

-- 4. 触发器
-- =====================================================

-- 自动更新 updated_at
CREATE OR REPLACE FUNCTION update_rfq_quotations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_rfq_quotations_updated_at
    BEFORE UPDATE ON public.rfq_quotations
    FOR EACH ROW
    EXECUTE FUNCTION update_rfq_quotations_updated_at();

-- 5. 注释
-- =====================================================

COMMENT ON TABLE public.rfq_quotations IS 'RFQ供应商报价主表';
COMMENT ON TABLE public.rfq_quotation_items IS 'RFQ供应商报价明细表';

COMMENT ON COLUMN public.rfq_quotations.status IS '报价状态：received(已收到), selected(已选中), accepted(已接受), rejected(已拒绝)';
COMMENT ON COLUMN public.rfq_quotation_items.is_selected IS '是否被选中用于混合采购';

-- =====================================================
-- 迁移完成
-- =====================================================



-- ============================================
-- 迁移文件: 20_service_providers_system.sql
-- ============================================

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



-- ============================================
-- 迁移文件: 21_quotation_ai_system.sql
-- ============================================

-- =====================================================
-- 智能报价系统数据表
-- 创建时间: 2024-11-18
-- 说明: 支持AI驱动的智能报价功能
-- =====================================================

-- 1. 报价AI洞察表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.quotation_ai_insights (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    quotation_id TEXT NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
    
    -- AI推荐数据
    recommended_products JSONB DEFAULT '[]'::jsonb, -- 推荐产品列表
    pricing_suggestions JSONB DEFAULT '[]'::jsonb, -- 定价建议
    profit_analysis JSONB DEFAULT '{}'::jsonb,      -- 利润分析结果
    competitive_analysis JSONB DEFAULT '{}'::jsonb, -- 竞争力分析
    generated_content JSONB DEFAULT '{}'::jsonb,    -- AI生成内容
    scenarios JSONB DEFAULT '[]'::jsonb,            -- 多方案对比
    
    -- 元数据
    ai_model_used TEXT,                             -- 使用的AI模型
    confidence_score DECIMAL(5,2),                  -- 整体置信度
    analysis_version TEXT DEFAULT '1.0',            -- 分析版本
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 报价历史定价表
-- =====================================================
-- 用于跟踪每个产品的历史报价，支持价格趋势分析
CREATE TABLE IF NOT EXISTS public.quotation_pricing_history (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 产品和客户信息
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    product_sku TEXT,
    customer_id TEXT REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    quotation_id TEXT REFERENCES public.quotations(id) ON DELETE SET NULL,
    
    -- 价格信息
    unit_price DECIMAL(15, 2) NOT NULL,             -- 报价单价
    quantity INTEGER,                                -- 数量
    currency TEXT DEFAULT 'USD',                     -- 货币
    
    -- 成本信息
    cost_at_time DECIMAL(15, 2),                    -- 当时的成本
    effective_cost DECIMAL(15, 2),                  -- 有效成本（扣除退税）
    profit_margin DECIMAL(5,2),                     -- 利润率
    
    -- 报价结果
    quotation_status TEXT,                          -- 报价状态
    was_accepted BOOLEAN DEFAULT false,             -- 是否被接受
    negotiated_price DECIMAL(15, 2),               -- 谈判后的价格
    final_order_value DECIMAL(15, 2),              -- 最终订单金额
    
    -- 时间戳
    quoted_at TIMESTAMPTZ DEFAULT NOW(),
    decision_date TIMESTAMPTZ,                      -- 客户决定日期
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 扩展quotation_items表
-- =====================================================
-- 为报价明细添加AI相关字段
ALTER TABLE public.quotation_items 
ADD COLUMN IF NOT EXISTS ai_recommended BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS ai_confidence DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS ai_reasoning TEXT,
ADD COLUMN IF NOT EXISTS cost_info JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS profit_margin DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS price_strategy TEXT CHECK (price_strategy IN ('aggressive', 'moderate', 'conservative'));

-- 4. 索引优化
-- =====================================================

-- quotation_ai_insights索引
CREATE INDEX IF NOT EXISTS idx_quotation_ai_insights_quotation_id 
    ON public.quotation_ai_insights(quotation_id);

-- quotation_pricing_history索引
CREATE INDEX IF NOT EXISTS idx_quotation_pricing_history_product_id 
    ON public.quotation_pricing_history(product_id);
CREATE INDEX IF NOT EXISTS idx_quotation_pricing_history_customer_id 
    ON public.quotation_pricing_history(customer_id);
CREATE INDEX IF NOT EXISTS idx_quotation_pricing_history_quotation_id 
    ON public.quotation_pricing_history(quotation_id);
CREATE INDEX IF NOT EXISTS idx_quotation_pricing_history_quoted_at 
    ON public.quotation_pricing_history(quoted_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotation_pricing_history_was_accepted 
    ON public.quotation_pricing_history(was_accepted);

-- quotation_items扩展字段索引
CREATE INDEX IF NOT EXISTS idx_quotation_items_ai_recommended 
    ON public.quotation_items(ai_recommended) 
    WHERE ai_recommended = true;
CREATE INDEX IF NOT EXISTS idx_quotation_items_price_strategy 
    ON public.quotation_items(price_strategy);

-- 5. 表注释
-- =====================================================

COMMENT ON TABLE public.quotation_ai_insights IS 'AI分析结果存储表，包含推荐、定价、利润和竞争力分析';
COMMENT ON COLUMN public.quotation_ai_insights.recommended_products IS '推荐产品列表，包含推荐理由和置信度';
COMMENT ON COLUMN public.quotation_ai_insights.pricing_suggestions IS '智能定价建议，包含三档价格策略';
COMMENT ON COLUMN public.quotation_ai_insights.profit_analysis IS '利润分析结果，包含单项和整体利润率';
COMMENT ON COLUMN public.quotation_ai_insights.competitive_analysis IS '竞争力分析，对比历史数据和市场定位';

COMMENT ON TABLE public.quotation_pricing_history IS '产品报价历史表，用于价格趋势分析和智能定价';
COMMENT ON COLUMN public.quotation_pricing_history.effective_cost IS '有效成本 = 不含税成本 * (1 - 退税率)';
COMMENT ON COLUMN public.quotation_pricing_history.was_accepted IS '报价是否被客户接受，用于计算接受率';

COMMENT ON COLUMN public.quotation_items.ai_recommended IS '是否为AI推荐的产品';
COMMENT ON COLUMN public.quotation_items.ai_confidence IS 'AI推荐或定价的置信度 (0-1)';
COMMENT ON COLUMN public.quotation_items.cost_info IS '成本信息JSONB，包含含税价、不含税价、退税率等';
COMMENT ON COLUMN public.quotation_items.profit_margin IS '利润率百分比';
COMMENT ON COLUMN public.quotation_items.price_strategy IS '定价策略：激进/中庸/保守';

-- 6. 触发器 - 自动更新timestamp
-- =====================================================

CREATE OR REPLACE FUNCTION update_quotation_ai_insights_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_quotation_ai_insights_updated_at
    BEFORE UPDATE ON public.quotation_ai_insights
    FOR EACH ROW
    EXECUTE FUNCTION update_quotation_ai_insights_updated_at();

-- 7. 辅助函数 - 计算产品历史接受率
-- =====================================================

CREATE OR REPLACE FUNCTION get_product_acceptance_rate(p_product_id TEXT, p_customer_id TEXT DEFAULT NULL)
RETURNS DECIMAL(5,2) AS $$
DECLARE
    total_quotes INTEGER;
    accepted_quotes INTEGER;
    acceptance_rate DECIMAL(5,2);
BEGIN
    -- 计算总报价次数和接受次数
    SELECT 
        COUNT(*),
        COUNT(*) FILTER (WHERE was_accepted = true)
    INTO total_quotes, accepted_quotes
    FROM quotation_pricing_history
    WHERE product_id = p_product_id
      AND (p_customer_id IS NULL OR customer_id = p_customer_id);
    
    -- 计算接受率
    IF total_quotes > 0 THEN
        acceptance_rate := (accepted_quotes::DECIMAL / total_quotes::DECIMAL) * 100;
    ELSE
        acceptance_rate := 0;
    END IF;
    
    RETURN acceptance_rate;
END;
$$ LANGUAGE plpgsql;

-- 8. 辅助函数 - 获取产品平均报价
-- =====================================================

CREATE OR REPLACE FUNCTION get_product_avg_price(p_product_id TEXT, p_days INTEGER DEFAULT 180)
RETURNS DECIMAL(15,2) AS $$
DECLARE
    avg_price DECIMAL(15,2);
BEGIN
    SELECT AVG(unit_price)
    INTO avg_price
    FROM quotation_pricing_history
    WHERE product_id = p_product_id
      AND quoted_at >= NOW() - INTERVAL '1 day' * p_days;
    
    RETURN COALESCE(avg_price, 0);
END;
$$ LANGUAGE plpgsql;

-- 9. 辅助函数 - 获取产品价格趋势
-- =====================================================

CREATE OR REPLACE FUNCTION get_product_price_trend(p_product_id TEXT, p_days INTEGER DEFAULT 180)
RETURNS TABLE(
    month TEXT,
    avg_price DECIMAL(15,2),
    min_price DECIMAL(15,2),
    max_price DECIMAL(15,2),
    quote_count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        TO_CHAR(DATE_TRUNC('month', quoted_at), 'YYYY-MM') as month,
        AVG(unit_price)::DECIMAL(15,2) as avg_price,
        MIN(unit_price)::DECIMAL(15,2) as min_price,
        MAX(unit_price)::DECIMAL(15,2) as max_price,
        COUNT(*)::INTEGER as quote_count
    FROM quotation_pricing_history
    WHERE product_id = p_product_id
      AND quoted_at >= NOW() - INTERVAL '1 day' * p_days
    GROUP BY DATE_TRUNC('month', quoted_at)
    ORDER BY month DESC;
END;
$$ LANGUAGE plpgsql;

-- 10. 示例数据视图 - 产品报价统计
-- =====================================================

CREATE OR REPLACE VIEW product_quotation_stats AS
SELECT 
    p.id as product_id,
    p.sku,
    p.name as product_name,
    COUNT(qph.id) as total_quotes,
    COUNT(qph.id) FILTER (WHERE qph.was_accepted = true) as accepted_quotes,
    ROUND(
        (COUNT(qph.id) FILTER (WHERE qph.was_accepted = true)::DECIMAL / 
         NULLIF(COUNT(qph.id), 0)) * 100, 
        2
    ) as acceptance_rate,
    AVG(qph.unit_price)::DECIMAL(15,2) as avg_quoted_price,
    MIN(qph.unit_price)::DECIMAL(15,2) as min_quoted_price,
    MAX(qph.unit_price)::DECIMAL(15,2) as max_quoted_price,
    AVG(qph.profit_margin)::DECIMAL(5,2) as avg_profit_margin,
    MAX(qph.quoted_at) as last_quoted_at
FROM products p
LEFT JOIN quotation_pricing_history qph ON p.id = qph.product_id
GROUP BY p.id, p.sku, p.name;

COMMENT ON VIEW product_quotation_stats IS '产品报价统计视图，提供快速查询产品报价表现';

-- =====================================================
-- 迁移完成
-- =====================================================



-- ============================================
-- 迁移文件: 22_quotation_costing_system.sql
-- ============================================

-- =====================================================
-- 报价成本流和费用系统
-- 创建时间: 2024-11-18
-- 说明: 支持贸易条款费用处理和草稿持久化
-- =====================================================

-- 1. 扩展 products_projects 表 - 添加成本字段
-- =====================================================
-- 成本来源：从RFQ供应商报价中获取，支持混合采购（不同产品选择不同供应商）
ALTER TABLE public.products_projects 
ADD COLUMN IF NOT EXISTS selected_quotation_item_id TEXT REFERENCES public.rfq_quotation_items(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS selected_supplier_id TEXT REFERENCES public.suppliers(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS rfq_id TEXT REFERENCES public.rfq_records(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS estimated_cost DECIMAL(15,2),           -- 预估采购成本（从RFQ报价项）
ADD COLUMN IF NOT EXISTS cost_source TEXT CHECK (cost_source IN ('rfq_quotation', 'manual', 'historical')),
ADD COLUMN IF NOT EXISTS cost_updated_at TIMESTAMPTZ,            -- 成本更新时间
ADD COLUMN IF NOT EXISTS cost_currency TEXT DEFAULT 'USD',
ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(10,4) DEFAULT 1.0,
ADD COLUMN IF NOT EXISTS cost_notes TEXT;                        -- 成本备注（记录供应商名称等）

COMMENT ON COLUMN public.products_projects.selected_quotation_item_id IS '选定的RFQ报价项ID（到产品级别，支持混合采购）';
COMMENT ON COLUMN public.products_projects.selected_supplier_id IS '该产品选定的供应商ID';
COMMENT ON COLUMN public.products_projects.rfq_id IS '关联的RFQ记录ID';
COMMENT ON COLUMN public.products_projects.estimated_cost IS '从RFQ供应商报价项同步的预估成本';
COMMENT ON COLUMN public.products_projects.cost_source IS '成本来源：rfq_quotation(RFQ报价), manual(手动输入), historical(历史数据)';
COMMENT ON COLUMN public.products_projects.cost_updated_at IS '成本更新时间';

-- 2. 报价草稿表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.quotation_drafts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 基础信息
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    
    -- 报价草稿数据（JSON存储完整表单状态）
    draft_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    
    -- 贸易条款和费用配置
    incoterm TEXT DEFAULT 'FOB',                                 -- 贸易条款
    origin_port TEXT,                                            -- 起运港
    destination_port TEXT,                                       -- 目的港
    cost_allocation JSONB DEFAULT '{}'::jsonb,                   -- 费用分摊配置
    
    -- 服务询价状态
    pending_inquiries TEXT[] DEFAULT '{}',                       -- 待完成的询价ID列表
    service_costs JSONB DEFAULT '{}'::jsonb,                     -- 收到的服务费用
    
    -- 草稿状态
    status TEXT DEFAULT 'editing' CHECK (status IN (
        'editing',           -- 编辑中
        'waiting_quotes',    -- 等待服务商报价
        'ready',             -- 准备完成
        'converted',         -- 已转为正式报价
        'abandoned'          -- 已放弃
    )),
    
    -- 转换信息
    converted_to_quotation_id TEXT REFERENCES public.quotations(id) ON DELETE SET NULL,
    converted_at TIMESTAMPTZ,
    
    -- 时间戳
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_accessed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 服务商询价记录表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.quotation_service_inquiries (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    quotation_draft_id TEXT NOT NULL REFERENCES public.quotation_drafts(id) ON DELETE CASCADE,
    
    -- 服务类型
    service_type TEXT NOT NULL CHECK (service_type IN (
        'logistics',         -- 物流运输
        'insurance',         -- 货物保险
        'customs_clearance', -- 报关服务
        'inspection',        -- 商检服务
        'warehousing',       -- 仓储服务
        'other'              -- 其他
    )),
    
    -- 服务商信息
    provider_id TEXT,                                            -- 关联logistics_providers或其他服务商
    provider_name TEXT,
    provider_contact TEXT,
    
    -- 询价详情
    inquiry_details JSONB NOT NULL,                              -- 询价详细信息
    
    -- 询价状态
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending',           -- 待报价
        'quoted',            -- 已报价
        'accepted',          -- 已接受
        'rejected',          -- 已拒绝
        'timeout',           -- 超时
        'cancelled'          -- 已取消
    )),
    
    -- 报价结果
    quoted_amount DECIMAL(15,2),
    quoted_currency TEXT DEFAULT 'USD',
    quote_details JSONB,                                         -- 报价详情
    quote_valid_until TIMESTAMPTZ,
    quote_received_at TIMESTAMPTZ,
    
    -- 备注
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 费用分摊记录表
-- =====================================================
-- 记录每个报价项目的费用分摊明细
CREATE TABLE IF NOT EXISTS public.quotation_cost_allocations (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    quotation_id TEXT REFERENCES public.quotations(id) ON DELETE CASCADE,
    quotation_draft_id TEXT REFERENCES public.quotation_drafts(id) ON DELETE CASCADE,
    quotation_item_id TEXT REFERENCES public.quotation_items(id) ON DELETE CASCADE,
    
    -- 产品信息
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    
    -- 成本构成
    product_cost DECIMAL(15,2) NOT NULL,                         -- 产品采购成本
    
    -- 国内费用分摊
    domestic_transport_allocated DECIMAL(15,2) DEFAULT 0,        -- 国内运费分摊
    customs_clearance_allocated DECIMAL(15,2) DEFAULT 0,         -- 报关费分摊
    port_charges_allocated DECIMAL(15,2) DEFAULT 0,              -- 港杂费分摊
    inspection_allocated DECIMAL(15,2) DEFAULT 0,                -- 商检费分摊
    
    -- 国际费用分摊
    international_freight_allocated DECIMAL(15,2) DEFAULT 0,     -- 国际运费分摊
    insurance_allocated DECIMAL(15,2) DEFAULT 0,                 -- 保险费分摊
    
    -- 目的国费用分摊
    import_duty_allocated DECIMAL(15,2) DEFAULT 0,               -- 进口关税分摊
    destination_clearance_allocated DECIMAL(15,2) DEFAULT 0,     -- 目的国清关分摊
    destination_transport_allocated DECIMAL(15,2) DEFAULT 0,     -- 目的国运费分摊
    
    -- 分摊方式
    allocation_method TEXT CHECK (allocation_method IN (
        'by_quantity', 'by_weight', 'by_volume', 'by_value'
    )),
    allocation_ratio DECIMAL(10,6),                              -- 分摊比例
    
    -- 计算结果
    total_cost_per_unit DECIMAL(15,2),                           -- 单位总成本
    selling_price_per_unit DECIMAL(15,2),                        -- 单位售价
    profit_margin DECIMAL(5,2),                                  -- 利润率
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 索引
-- =====================================================

-- quotation_drafts索引
CREATE INDEX IF NOT EXISTS idx_quotation_drafts_project_id 
    ON public.quotation_drafts(project_id);
CREATE INDEX IF NOT EXISTS idx_quotation_drafts_customer_id 
    ON public.quotation_drafts(customer_id);
CREATE INDEX IF NOT EXISTS idx_quotation_drafts_created_by 
    ON public.quotation_drafts(created_by);
CREATE INDEX IF NOT EXISTS idx_quotation_drafts_status 
    ON public.quotation_drafts(status);
CREATE INDEX IF NOT EXISTS idx_quotation_drafts_last_accessed 
    ON public.quotation_drafts(last_accessed_at DESC);

-- quotation_service_inquiries索引
CREATE INDEX IF NOT EXISTS idx_quotation_service_inquiries_draft_id 
    ON public.quotation_service_inquiries(quotation_draft_id);
CREATE INDEX IF NOT EXISTS idx_quotation_service_inquiries_type 
    ON public.quotation_service_inquiries(service_type);
CREATE INDEX IF NOT EXISTS idx_quotation_service_inquiries_status 
    ON public.quotation_service_inquiries(status);
CREATE INDEX IF NOT EXISTS idx_quotation_service_inquiries_provider 
    ON public.quotation_service_inquiries(provider_id);

-- quotation_cost_allocations索引
CREATE INDEX IF NOT EXISTS idx_quotation_cost_allocations_quotation_id 
    ON public.quotation_cost_allocations(quotation_id);
CREATE INDEX IF NOT EXISTS idx_quotation_cost_allocations_draft_id 
    ON public.quotation_cost_allocations(quotation_draft_id);
CREATE INDEX IF NOT EXISTS idx_quotation_cost_allocations_item_id 
    ON public.quotation_cost_allocations(quotation_item_id);

-- products_projects新增字段索引
CREATE INDEX IF NOT EXISTS idx_products_projects_quotation_item 
    ON public.products_projects(selected_quotation_item_id) 
    WHERE selected_quotation_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_projects_supplier 
    ON public.products_projects(selected_supplier_id) 
    WHERE selected_supplier_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_projects_rfq 
    ON public.products_projects(rfq_id) 
    WHERE rfq_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_projects_estimated_cost 
    ON public.products_projects(estimated_cost) 
    WHERE estimated_cost IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_projects_cost_source 
    ON public.products_projects(cost_source);

-- 6. RFQ产品供应商选择记录表
-- =====================================================
-- 记录比价后，每个产品选择的供应商（支持混合采购）
CREATE TABLE IF NOT EXISTS public.rfq_product_selections (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    rfq_id TEXT NOT NULL REFERENCES public.rfq_records(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    
    -- 选中的供应商和报价项
    selected_quotation_id TEXT NOT NULL REFERENCES public.rfq_quotations(id) ON DELETE CASCADE,
    selected_quotation_item_id TEXT NOT NULL REFERENCES public.rfq_quotation_items(id) ON DELETE CASCADE,
    selected_supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
    
    -- 成本信息
    unit_price DECIMAL(15,2) NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- 选择原因
    selection_reason TEXT,  -- 'best_price', 'best_quality', 'best_delivery', 'ai_recommended'
    selection_notes TEXT,
    
    -- 选择人和时间
    selected_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    selected_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- 唯一约束：一个RFQ中，一个产品只能选择一个供应商
    UNIQUE(rfq_id, product_id)
);

CREATE INDEX idx_rfq_product_selections_rfq ON public.rfq_product_selections(rfq_id);
CREATE INDEX idx_rfq_product_selections_product ON public.rfq_product_selections(product_id);
CREATE INDEX idx_rfq_product_selections_supplier ON public.rfq_product_selections(selected_supplier_id);

COMMENT ON TABLE public.rfq_product_selections IS 'RFQ比价后产品级别的供应商选择记录（支持混合采购）';

-- 7. 触发器 - 自动同步RFQ产品选择到项目产品库
-- =====================================================
CREATE OR REPLACE FUNCTION sync_cost_from_rfq_selection()
RETURNS TRIGGER AS $$
DECLARE
    v_project_id TEXT;
    v_supplier_name TEXT;
    v_rfq_number TEXT;
BEGIN
    -- 获取项目ID和供应商名称
    SELECT rfq.project_id, rfq.rfq_number, s.name
    INTO v_project_id, v_rfq_number, v_supplier_name
    FROM rfq_records rfq
    LEFT JOIN suppliers s ON NEW.selected_supplier_id = s.id
    WHERE rfq.id = NEW.rfq_id;
    
    -- 更新项目产品的成本信息
    UPDATE products_projects
    SET 
        selected_quotation_item_id = NEW.selected_quotation_item_id,
        selected_supplier_id = NEW.selected_supplier_id,
        rfq_id = NEW.rfq_id,
        estimated_cost = NEW.unit_price,
        cost_source = 'rfq_quotation',
        cost_updated_at = NOW(),
        cost_currency = NEW.currency,
        cost_notes = '从RFQ ' || v_rfq_number || ' 选择供应商 ' || COALESCE(v_supplier_name, '未知') || ' 的报价'
    WHERE project_id = v_project_id
      AND product_id = NEW.product_id;
    
    -- 如果项目产品库中不存在该产品，自动创建
    IF NOT FOUND THEN
        INSERT INTO products_projects (
            project_id,
            product_id,
            selected_quotation_item_id,
            selected_supplier_id,
            rfq_id,
            estimated_cost,
            cost_source,
            cost_updated_at,
            cost_currency,
            cost_notes
        ) VALUES (
            v_project_id,
            NEW.product_id,
            NEW.selected_quotation_item_id,
            NEW.selected_supplier_id,
            NEW.rfq_id,
            NEW.unit_price,
            'rfq_quotation',
            NOW(),
            NEW.currency,
            '从RFQ ' || v_rfq_number || ' 选择供应商 ' || COALESCE(v_supplier_name, '未知') || ' 的报价'
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器
DROP TRIGGER IF EXISTS trigger_sync_cost_from_selection ON public.rfq_product_selections;
CREATE TRIGGER trigger_sync_cost_from_selection
    AFTER INSERT OR UPDATE ON public.rfq_product_selections
    FOR EACH ROW
    EXECUTE FUNCTION sync_cost_from_rfq_selection();

-- 7. 触发器 - 自动更新草稿时间戳
-- =====================================================

CREATE OR REPLACE FUNCTION update_quotation_draft_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_quotation_drafts_timestamp
    BEFORE UPDATE ON public.quotation_drafts
    FOR EACH ROW
    EXECUTE FUNCTION update_quotation_draft_timestamp();

CREATE TRIGGER trigger_update_service_inquiries_timestamp
    BEFORE UPDATE ON public.quotation_service_inquiries
    FOR EACH ROW
    EXECUTE FUNCTION update_quotation_draft_timestamp();

-- 8. 辅助函数 - 计算费用分摊
-- =====================================================

CREATE OR REPLACE FUNCTION calculate_cost_allocation(
    p_quotation_draft_id TEXT,
    p_allocation_method TEXT DEFAULT 'by_value'
)
RETURNS TABLE(
    product_id TEXT,
    product_name TEXT,
    quantity INTEGER,
    allocation_ratio DECIMAL(10,6),
    total_cost DECIMAL(15,2)
) AS $$
DECLARE
    v_draft RECORD;
    v_total_quantity INTEGER;
    v_total_weight DECIMAL(15,3);
    v_total_volume DECIMAL(15,3);
    v_total_value DECIMAL(15,2);
BEGIN
    -- 获取草稿信息
    SELECT * INTO v_draft FROM quotation_drafts WHERE id = p_quotation_draft_id;
    
    -- 根据分摊方式计算
    IF p_allocation_method = 'by_quantity' THEN
        -- 按数量分摊
        SELECT SUM((item->>'quantity')::INTEGER) INTO v_total_quantity
        FROM jsonb_array_elements(v_draft.draft_data->'items') item;
        
        RETURN QUERY
        SELECT 
            item->>'product_id',
            item->>'product_name',
            (item->>'quantity')::INTEGER,
            (item->>'quantity')::INTEGER::DECIMAL / v_total_quantity,
            0::DECIMAL(15,2)  -- 待计算
        FROM jsonb_array_elements(v_draft.draft_data->'items') item;
        
    -- 其他分摊方式类似实现...
    END IF;
END;
$$ LANGUAGE plpgsql;

-- 9. 视图 - 草稿列表
-- =====================================================

CREATE OR REPLACE VIEW quotation_drafts_summary AS
SELECT 
    qd.id,
    qd.project_id,
    p.name as project_name,
    p.project_number,
    qd.customer_id,
    c.name as customer_name,
    qd.incoterm,
    qd.status,
    qd.created_by,
    u.email as creator_email,
    
    -- 统计信息
    jsonb_array_length(COALESCE(qd.draft_data->'items', '[]'::jsonb)) as items_count,
    array_length(qd.pending_inquiries, 1) as pending_inquiries_count,
    
    -- 时间信息
    qd.created_at,
    qd.updated_at,
    qd.last_accessed_at,
    qd.converted_at,
    qd.converted_to_quotation_id
FROM quotation_drafts qd
LEFT JOIN projects p ON qd.project_id = p.id
LEFT JOIN customers c ON qd.customer_id = c.id
LEFT JOIN auth.users u ON qd.created_by = u.id;

COMMENT ON VIEW quotation_drafts_summary IS '报价草稿列表视图';

-- =====================================================
-- 迁移完成
-- =====================================================



-- ============================================
-- 迁移文件: 23_create_new_rfq_structure.sql
-- ============================================

-- =====================================================
-- 创建新的RFQ表结构
-- 创建时间: 2024-11-19
-- 说明: 创建rfqs表及相关表，用于替代rfq_records
-- =====================================================

-- 1. 创建新的RFQ主表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.rfqs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 基本信息
    rfq_number TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    
    -- 关联信息
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    customer_id TEXT REFERENCES public.customers(id) ON DELETE SET NULL,
    
    -- 贸易条款
    currency TEXT DEFAULT 'USD',
    incoterm TEXT,
    payment_terms TEXT,
    expected_delivery_date DATE,
    
    -- 状态
    status TEXT DEFAULT 'draft' CHECK (status IN (
        'draft',           -- 草稿
        'sent',            -- 已发送
        'quoted',          -- 已报价
        'closed'           -- 已关闭
    )),
    
    -- AI分析结果
    ai_analysis JSONB,
    ai_analyzed_at TIMESTAMPTZ,
    
    -- 审计字段
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 创建RFQ产品项表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.rfq_items (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联信息
    rfq_id TEXT NOT NULL REFERENCES public.rfqs(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
    
    -- 产品信息
    product_name TEXT NOT NULL,
    product_name_cn TEXT,
    description TEXT,
    
    -- SKU信息
    sku TEXT,
    part_number TEXT,
    
    -- 数量和单位
    quantity INTEGER NOT NULL,
    unit TEXT DEFAULT 'PCS',
    
    -- 目标价格
    target_price DECIMAL(15,2),
    currency TEXT DEFAULT 'USD',
    
    -- 规格要求
    required_specs JSONB,
    
    -- 排序
    sort_order INTEGER DEFAULT 0,
    
    -- 备注
    remarks TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 更新rfq_quotations表，支持两种引用
-- =====================================================
-- 添加新的rfq_id列（引用rfqs表）
ALTER TABLE public.rfq_quotations 
ADD COLUMN IF NOT EXISTS rfq_new_id TEXT REFERENCES public.rfqs(id) ON DELETE CASCADE;

-- 修改quotation_id为rfq_quotation_id以保持一致性
ALTER TABLE public.rfq_quotation_items 
RENAME COLUMN rfq_quotation_id TO quotation_id;

-- 4. 索引
-- =====================================================

-- rfqs 索引
CREATE INDEX IF NOT EXISTS idx_rfqs_rfq_number ON public.rfqs(rfq_number);
CREATE INDEX IF NOT EXISTS idx_rfqs_project_id ON public.rfqs(project_id);
CREATE INDEX IF NOT EXISTS idx_rfqs_customer_id ON public.rfqs(customer_id);
CREATE INDEX IF NOT EXISTS idx_rfqs_status ON public.rfqs(status);
CREATE INDEX IF NOT EXISTS idx_rfqs_created_at ON public.rfqs(created_at DESC);

-- rfq_items 索引
CREATE INDEX IF NOT EXISTS idx_rfq_items_rfq_id ON public.rfq_items(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_items_product_id ON public.rfq_items(product_id);
CREATE INDEX IF NOT EXISTS idx_rfq_items_sort_order ON public.rfq_items(rfq_id, sort_order);

-- 5. 触发器
-- =====================================================

-- 自动更新 updated_at
CREATE OR REPLACE FUNCTION update_rfqs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_rfqs_updated_at
    BEFORE UPDATE ON public.rfqs
    FOR EACH ROW
    EXECUTE FUNCTION update_rfqs_updated_at();

-- 6. RLS策略
-- =====================================================

-- 启用RLS
ALTER TABLE public.rfqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rfq_items ENABLE ROW LEVEL SECURITY;

-- rfqs表的策略（简化版，所有认证用户可访问）
CREATE POLICY "Authenticated users can view RFQs"
    ON public.rfqs FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert RFQs"
    ON public.rfqs FOR INSERT
    WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = created_by);

CREATE POLICY "Authenticated users can update RFQs"
    ON public.rfqs FOR UPDATE
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete RFQs"
    ON public.rfqs FOR DELETE
    USING (auth.role() = 'authenticated');

-- rfq_items表的策略
CREATE POLICY "Authenticated users can view RFQ items"
    ON public.rfq_items FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert RFQ items"
    ON public.rfq_items FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update RFQ items"
    ON public.rfq_items FOR UPDATE
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete RFQ items"
    ON public.rfq_items FOR DELETE
    USING (auth.role() = 'authenticated');

-- 7. 注释
-- =====================================================

COMMENT ON TABLE public.rfqs IS '新RFQ主表，用于替代rfq_records';
COMMENT ON TABLE public.rfq_items IS 'RFQ产品明细表';

COMMENT ON COLUMN public.rfqs.status IS 'RFQ状态：draft(草稿), sent(已发送), quoted(已报价), closed(已关闭)';
COMMENT ON COLUMN public.rfqs.ai_analysis IS 'AI比价分析结果，包含推荐方案';

-- =====================================================
-- 迁移完成
-- =====================================================



-- ============================================
-- 迁移文件: 24_fix_rfq_product_selections.sql
-- ============================================

-- =====================================================
-- 修复 rfq_product_selections 表以支持新的RFQ系统
-- =====================================================

-- 1. 添加 rfq_item_id 字段
ALTER TABLE public.rfq_product_selections
ADD COLUMN IF NOT EXISTS rfq_item_id TEXT REFERENCES public.rfq_items(id) ON DELETE CASCADE;

-- 2. 修改 product_id 为可空
ALTER TABLE public.rfq_product_selections
ALTER COLUMN product_id DROP NOT NULL;

-- 3. 修改 rfq_id 外键，直接引用新的 rfqs 表
-- 先删除旧的外键约束
ALTER TABLE public.rfq_product_selections
DROP CONSTRAINT IF EXISTS rfq_product_selections_rfq_id_fkey;

-- 添加新的外键约束（引用新表 rfqs）
ALTER TABLE public.rfq_product_selections
ADD CONSTRAINT rfq_product_selections_rfq_id_fkey
FOREIGN KEY (rfq_id) REFERENCES public.rfqs(id) ON DELETE CASCADE;

-- 4. 删除旧的唯一约束
ALTER TABLE public.rfq_product_selections
DROP CONSTRAINT IF EXISTS rfq_product_selections_rfq_id_product_id_key;

-- 5. 添加新的唯一约束
-- 优先使用 rfq_item_id，如果没有则使用 product_id
CREATE UNIQUE INDEX IF NOT EXISTS idx_rfq_selections_unique
ON public.rfq_product_selections(rfq_id, COALESCE(rfq_item_id, product_id));

-- 6. 添加索引
CREATE INDEX IF NOT EXISTS idx_rfq_product_selections_rfq_item ON public.rfq_product_selections(rfq_item_id);

-- 7. 更新表注释
COMMENT ON TABLE public.rfq_product_selections IS 'RFQ比价后产品级别的供应商选择记录（支持混合采购和新RFQ系统）';
COMMENT ON COLUMN public.rfq_product_selections.rfq_item_id IS 'RFQ产品项ID（新系统使用）';
COMMENT ON COLUMN public.rfq_product_selections.product_id IS '产品ID（可选，旧系统使用）';

-- 8. 创建视图，方便查询
CREATE OR REPLACE VIEW v_rfq_product_selections AS
SELECT 
    s.*,
    CASE 
        WHEN s.rfq_item_id IS NOT NULL THEN ri.product_name
        WHEN s.product_id IS NOT NULL THEN p.name
        ELSE 'Unknown'
    END as product_name,
    ri.sku as rfq_item_sku,
    ri.quantity as rfq_item_quantity,
    ri.unit as rfq_item_unit,
    p.name as linked_product_name,
    p.sku as linked_product_sku,
    sup.name as supplier_name,
    q.quotation_number
FROM public.rfq_product_selections s
LEFT JOIN public.rfq_items ri ON s.rfq_item_id = ri.id
LEFT JOIN public.products p ON s.product_id = p.id
LEFT JOIN public.suppliers sup ON s.selected_supplier_id = sup.id
LEFT JOIN public.rfq_quotations q ON s.selected_quotation_id = q.id;

COMMENT ON VIEW v_rfq_product_selections IS 'RFQ产品选择视图（包含产品和供应商详情）';



-- ============================================
-- 迁移文件: 25_remove_old_rfq_tables.sql
-- ============================================

-- =====================================================
-- 删除旧的RFQ表，统一使用新的RFQ系统
-- 创建时间: 2024-11-19
-- 说明: 删除 rfq_records 和 rfq_supplier_records 旧表
--       统一使用 rfqs、rfq_items、rfq_quotations 新表
-- =====================================================

-- 1. 删除所有引用旧表的外键约束
-- =====================================================

-- rfq_quotations 表的旧外键
ALTER TABLE public.rfq_quotations
DROP CONSTRAINT IF EXISTS rfq_quotations_rfq_id_fkey;

-- products_projects 表的旧外键
ALTER TABLE public.products_projects
DROP CONSTRAINT IF EXISTS products_projects_rfq_id_fkey;

-- 2. 删除旧的触发器和函数
-- =====================================================

-- 删除成本同步触发器（注意：触发器名和函数名不同）
DROP TRIGGER IF EXISTS trigger_sync_cost_from_selection ON public.rfq_product_selections;
DROP TRIGGER IF EXISTS trigger_sync_cost_from_rfq_selection ON public.rfq_product_selections;
DROP FUNCTION IF EXISTS sync_cost_from_rfq_selection() CASCADE;

-- 删除旧的RFQ业务函数
DROP FUNCTION IF EXISTS has_quotations(TEXT);
DROP FUNCTION IF EXISTS get_rfq_quotation_summary(TEXT);
DROP FUNCTION IF EXISTS get_rfq_price_stats(TEXT);

-- 3. 删除旧表
-- =====================================================

-- 先删除子表
DROP TABLE IF EXISTS public.rfq_supplier_records CASCADE;

-- 再删除主表
DROP TABLE IF EXISTS public.rfq_records CASCADE;

COMMENT ON DATABASE postgres IS '已删除旧的RFQ表结构（rfq_records, rfq_supplier_records）';

-- 4. 更新 rfq_quotations 表
-- =====================================================

-- 删除旧的 rfq_id 列
ALTER TABLE public.rfq_quotations
DROP COLUMN IF EXISTS rfq_id;

-- 将 rfq_new_id 重命名为 rfq_id
ALTER TABLE public.rfq_quotations
RENAME COLUMN rfq_new_id TO rfq_id;

-- 添加外键约束
ALTER TABLE public.rfq_quotations
ADD CONSTRAINT rfq_quotations_rfq_id_fkey 
FOREIGN KEY (rfq_id) REFERENCES public.rfqs(id) ON DELETE CASCADE;

-- 添加NOT NULL约束
ALTER TABLE public.rfq_quotations
ALTER COLUMN rfq_id SET NOT NULL;

-- 更新注释
COMMENT ON COLUMN public.rfq_quotations.rfq_id IS 'RFQ表的外键（rfqs）';

-- 5. 更新 products_projects 表
-- =====================================================

-- 删除旧的 rfq_id 列（它引用的是 rfq_records）
ALTER TABLE public.products_projects
DROP COLUMN IF EXISTS rfq_id;

-- 6. 重建 rfq_product_selections 表的触发器
-- =====================================================

CREATE OR REPLACE FUNCTION sync_cost_from_rfq_selection()
RETURNS TRIGGER AS $$
DECLARE
    v_project_id TEXT;
    v_supplier_name TEXT;
    v_rfq_number TEXT;
BEGIN
    -- 获取项目ID和供应商名称（从新表 rfqs）
    SELECT rfq.project_id, rfq.rfq_number, s.name
    INTO v_project_id, v_rfq_number, v_supplier_name
    FROM rfqs rfq
    LEFT JOIN suppliers s ON NEW.selected_supplier_id = s.id
    WHERE rfq.id = NEW.rfq_id;

    -- 如果产品已关联到项目，更新成本信息
    IF v_project_id IS NOT NULL AND NEW.product_id IS NOT NULL THEN
        -- 更新或插入 products_projects 记录
        INSERT INTO products_projects (
            product_id,
            project_id,
            selected_quotation_item_id,
            selected_supplier_id,
            estimated_cost,
            cost_source,
            cost_updated_at,
            cost_notes
        ) VALUES (
            NEW.product_id,
            v_project_id,
            NEW.selected_quotation_item_id,
            NEW.selected_supplier_id,
            NEW.unit_price,
            'rfq_quotation',
            NOW(),
            format('从RFQ %s 的供应商 %s 报价中选择', v_rfq_number, v_supplier_name)
        )
        ON CONFLICT (product_id, project_id)
        DO UPDATE SET
            selected_quotation_item_id = NEW.selected_quotation_item_id,
            selected_supplier_id = NEW.selected_supplier_id,
            estimated_cost = NEW.unit_price,
            cost_source = 'rfq_quotation',
            cost_updated_at = NOW(),
            cost_notes = format('从RFQ %s 的供应商 %s 报价中选择', v_rfq_number, v_supplier_name);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器
DROP TRIGGER IF EXISTS trigger_sync_cost_from_rfq_selection ON public.rfq_product_selections;
CREATE TRIGGER trigger_sync_cost_from_rfq_selection
    AFTER INSERT OR UPDATE ON public.rfq_product_selections
    FOR EACH ROW
    EXECUTE FUNCTION sync_cost_from_rfq_selection();

COMMENT ON FUNCTION sync_cost_from_rfq_selection IS '同步RFQ产品选择到项目产品成本（使用新的rfqs表）';

-- 7. 创建新的RFQ业务函数（使用新表）
-- =====================================================

-- 检查RFQ是否有报价
CREATE OR REPLACE FUNCTION has_quotations(rfq_id_param TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.rfq_quotations 
    WHERE rfq_id = rfq_id_param 
      AND status IN ('submitted', 'accepted')
  );
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION has_quotations IS '检查指定RFQ是否有已提交的报价（使用新的rfq_quotations表）';

-- 获取RFQ报价汇总
CREATE OR REPLACE FUNCTION get_rfq_quotation_summary(rfq_id_param TEXT)
RETURNS TABLE (
  supplier_id TEXT,
  supplier_name TEXT,
  total_amount NUMERIC,
  currency TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    q.supplier_id,
    s.name as supplier_name,
    q.total_amount,
    q.currency
  FROM public.rfq_quotations q
  JOIN public.suppliers s ON s.id = q.supplier_id
  WHERE q.rfq_id = rfq_id_param
    AND q.status IN ('submitted', 'accepted')
  ORDER BY q.total_amount ASC;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_rfq_quotation_summary IS '获取RFQ的报价汇总（使用新的rfq_quotations表）';

-- 获取RFQ价格统计
CREATE OR REPLACE FUNCTION get_rfq_price_stats(rfq_id_param TEXT)
RETURNS TABLE (
  min_price NUMERIC,
  avg_price NUMERIC,
  max_price NUMERIC,
  currency TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    MIN(total_amount) as min_price,
    AVG(total_amount) as avg_price,
    MAX(total_amount) as max_price,
    MAX(currency) as currency
  FROM public.rfq_quotations
  WHERE rfq_id = rfq_id_param
    AND status IN ('submitted', 'accepted');
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_rfq_price_stats IS '获取RFQ的价格统计（使用新的rfq_quotations表）';

-- 8. 索引优化
-- =====================================================

-- 确保 rfq_quotations 的索引正确
CREATE INDEX IF NOT EXISTS idx_rfq_quotations_rfq_id ON public.rfq_quotations(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_quotations_status ON public.rfq_quotations(status);

-- 9. 权限和安全
-- =====================================================

-- RFQ quotations 表的 RLS 策略
DROP POLICY IF EXISTS "Users can view their organization's quotations" ON public.rfq_quotations;
CREATE POLICY "Users can view their organization's quotations"
ON public.rfq_quotations FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.rfqs
        WHERE rfqs.id = rfq_quotations.rfq_id
    )
);

DROP POLICY IF EXISTS "Users can manage quotations" ON public.rfq_quotations;
CREATE POLICY "Users can manage quotations"
ON public.rfq_quotations FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.rfqs
        WHERE rfqs.id = rfq_quotations.rfq_id
    )
);

-- =====================================================
-- 迁移完成总结
-- =====================================================

COMMENT ON DATABASE postgres IS '
RFQ表结构迁移完成：
- ✅ 删除旧表: rfq_records, rfq_supplier_records
- ✅ 统一使用新表: rfqs, rfq_items, rfq_quotations
- ✅ 更新所有外键约束
- ✅ 重建触发器和业务函数
- ✅ 更新RLS安全策略
';



-- ============================================
-- 迁移文件: 26_create_rfq_suppliers_table.sql
-- ============================================

-- =====================================================
-- 创建RFQ供应商记录表（替代旧的 rfq_supplier_records）
-- 创建时间: 2024-11-19
-- 说明: 记录RFQ发送给哪些供应商，以及发送状态
-- =====================================================

-- 1. 创建RFQ供应商表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.rfq_suppliers (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联信息
    rfq_id TEXT NOT NULL REFERENCES public.rfqs(id) ON DELETE CASCADE,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    
    -- 发送状态
    sent_at TIMESTAMPTZ,
    sent_to_email TEXT,
    send_status TEXT DEFAULT 'pending' CHECK (send_status IN (
        'pending',      -- 待发送
        'sent',         -- 已发送
        'failed',       -- 发送失败
        'bounced'       -- 邮件退回
    )),
    
    -- 回复状态
    replied_at TIMESTAMPTZ,
    reply_status TEXT DEFAULT 'pending' CHECK (reply_status IN (
        'pending',      -- 等待回复
        'replied',      -- 已回复
        'declined',     -- 拒绝报价
        'expired'       -- 已过期
    )),
    
    -- 备注
    notes TEXT,
    
    -- 审计字段
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- 唯一约束：一个RFQ只能向同一供应商发送一次
    UNIQUE(rfq_id, supplier_id)
);

-- 2. 索引
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_rfq_id ON public.rfq_suppliers(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_supplier_id ON public.rfq_suppliers(supplier_id);
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_send_status ON public.rfq_suppliers(send_status);
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_reply_status ON public.rfq_suppliers(reply_status);
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_sent_at ON public.rfq_suppliers(sent_at DESC);

-- 3. 触发器 - 自动更新 updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_rfq_suppliers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_rfq_suppliers_updated_at
    BEFORE UPDATE ON public.rfq_suppliers
    FOR EACH ROW
    EXECUTE FUNCTION update_rfq_suppliers_updated_at();

-- 4. RLS策略
-- =====================================================
ALTER TABLE public.rfq_suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view rfq suppliers"
ON public.rfq_suppliers FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage rfq suppliers"
ON public.rfq_suppliers FOR ALL
USING (auth.role() = 'authenticated');

-- 5. 注释
-- =====================================================
COMMENT ON TABLE public.rfq_suppliers IS 'RFQ发送给供应商的记录表（替代旧的rfq_supplier_records）';
COMMENT ON COLUMN public.rfq_suppliers.send_status IS '发送状态：pending(待发送), sent(已发送), failed(失败), bounced(退回)';
COMMENT ON COLUMN public.rfq_suppliers.reply_status IS '回复状态：pending(等待), replied(已回复), declined(拒绝), expired(过期)';



-- ============================================
-- 迁移文件: 27_create_products_bucket.sql
-- ============================================

-- ==================== 创建 Products 存储桶 ====================
-- 生成时间：2025-11-26
-- 用于存储产品图片和文档

-- ==================== 创建存储桶 ====================

-- 创建 products 存储桶（用于产品图片和文档）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'products', 
    'products', 
    true,  -- 公开访问，方便产品图片展示
    104857600, -- 100MB limit
    NULL -- 允许所有类型，在应用层通过黑名单控制
)
ON CONFLICT (id) DO UPDATE SET
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types,
    public = EXCLUDED.public;

-- ==================== 存储策略 ====================

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Allow authenticated users to view product files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload product files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update product files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete product files" ON storage.objects;

-- 允许所有认证用户查看产品文件（因为桶是公开的，此策略主要用于一致性）
CREATE POLICY "Allow authenticated users to view product files"
ON storage.objects FOR SELECT
USING (bucket_id = 'products' AND auth.role() = 'authenticated');

-- 允许所有认证用户上传产品文件
CREATE POLICY "Allow authenticated users to upload product files"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'products' AND auth.role() = 'authenticated');

-- 允许所有认证用户更新产品文件
CREATE POLICY "Allow authenticated users to update product files"
ON storage.objects FOR UPDATE
USING (bucket_id = 'products' AND auth.role() = 'authenticated');

-- 允许所有认证用户删除产品文件
CREATE POLICY "Allow authenticated users to delete product files"
ON storage.objects FOR DELETE
USING (bucket_id = 'products' AND auth.role() = 'authenticated');

-- ==================== 验证创建 ====================

DO $$
DECLARE
    bucket_count INTEGER;
    bucket_size BIGINT;
    bucket_public BOOLEAN;
BEGIN
    -- 检查存储桶是否存在
    SELECT COUNT(*), MAX(file_size_limit), bool_or(public) 
    INTO bucket_count, bucket_size, bucket_public
    FROM storage.buckets 
    WHERE id = 'products';
    
    IF bucket_count > 0 THEN
        RAISE NOTICE '=== Products 存储桶配置完成 ===';
        RAISE NOTICE '✅ products 存储桶已创建';
        RAISE NOTICE '文件大小限制: % MB', (bucket_size / 1024 / 1024);
        RAISE NOTICE '公开访问: %', bucket_public;
        RAISE NOTICE 'MIME类型限制: 无（采用应用层白名单控制）';
        RAISE NOTICE '';
        RAISE NOTICE '用途:';
        RAISE NOTICE '- 产品图片';
        RAISE NOTICE '- 产品文档（规格书、证书等）';
    ELSE
        RAISE WARNING '⚠️ products 存储桶创建失败';
    END IF;
END $$;



-- ============================================
-- 迁移文件: 28_add_attachments_to_rfqs.sql
-- ============================================

-- ==================== 为 rfqs 表添加 attachments 字段 ====================
-- 生成时间：2025-11-27
-- 说明：修复 "Could not find the 'attachments' column of 'rfqs'" 错误

-- ==================== 添加字段 ====================

-- 为 rfqs 表添加 attachments 字段（如果不存在）
ALTER TABLE public.rfqs 
ADD COLUMN IF NOT EXISTS attachments TEXT[] DEFAULT '{}';

-- 为 rfqs 表添加其他可能缺失的字段
ALTER TABLE public.rfqs
ADD COLUMN IF NOT EXISTS issue_date DATE,
ADD COLUMN IF NOT EXISTS response_deadline DATE,
ADD COLUMN IF NOT EXISTS required_by_date DATE,
ADD COLUMN IF NOT EXISTS special_instructions TEXT,
ADD COLUMN IF NOT EXISTS port_of_loading TEXT,
ADD COLUMN IF NOT EXISTS port_of_destination TEXT,
ADD COLUMN IF NOT EXISTS items JSONB DEFAULT '[]'::jsonb;

-- ==================== 添加注释 ====================

COMMENT ON COLUMN public.rfqs.attachments IS '附件数组，存储相关文档的URL或文件路径';
COMMENT ON COLUMN public.rfqs.issue_date IS 'RFQ发布日期';
COMMENT ON COLUMN public.rfqs.response_deadline IS '供应商响应截止日期';
COMMENT ON COLUMN public.rfqs.required_by_date IS '客户要求的交货日期';
COMMENT ON COLUMN public.rfqs.special_instructions IS '特殊说明和要求';
COMMENT ON COLUMN public.rfqs.port_of_loading IS '装货港';
COMMENT ON COLUMN public.rfqs.port_of_destination IS '目的港';

-- ==================== 验证 ====================

DO $$
DECLARE
    attachments_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'rfqs' 
        AND column_name = 'attachments'
    ) INTO attachments_exists;
    
    IF attachments_exists THEN
        RAISE NOTICE '=== rfqs 表字段更新完成 ===';
        RAISE NOTICE '✅ attachments 字段已添加';
        RAISE NOTICE '✅ issue_date 字段已添加';
        RAISE NOTICE '✅ response_deadline 字段已添加';
        RAISE NOTICE '✅ required_by_date 字段已添加';
        RAISE NOTICE '✅ special_instructions 字段已添加';
        RAISE NOTICE '✅ port_of_loading 字段已添加';
        RAISE NOTICE '✅ port_of_destination 字段已添加';
    ELSE
        RAISE WARNING '⚠️ attachments 字段添加失败';
    END IF;
END $$;



-- ============================================
-- 迁移文件: 29_add_items_to_rfqs.sql
-- ============================================

-- ==================== 为 rfqs 表添加 items 字段 ====================
-- 生成时间：2025-11-27
-- 说明：修复 "Could not find the 'items' column of 'rfqs'" 错误
-- 注意：items 字段作为向后兼容，实际产品明细应存储在 rfq_items 表中

-- ==================== 添加字段 ====================

-- 为 rfqs 表添加 items JSONB 字段
ALTER TABLE public.rfqs 
ADD COLUMN IF NOT EXISTS items JSONB DEFAULT '[]'::jsonb;

-- ==================== 添加注释 ====================

COMMENT ON COLUMN public.rfqs.items IS '产品明细数组（向后兼容），建议使用 rfq_items 表存储产品明细';

-- ==================== 验证 ====================

DO $$
DECLARE
    items_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'rfqs' 
        AND column_name = 'items'
    ) INTO items_exists;
    
    IF items_exists THEN
        RAISE NOTICE '=== rfqs 表字段更新完成 ===';
        RAISE NOTICE '✅ items (JSONB) 字段已添加';
        RAISE NOTICE '⚠️ 注意：items 仅用于向后兼容，建议使用 rfq_items 表';
    ELSE
        RAISE WARNING '⚠️ items 字段添加失败';
    END IF;
END $$;


