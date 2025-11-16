-- ==================== 供应商管理表 ====================
-- 生成时间：2025-11-13
-- 包含：供应商、供应商联系人、供应商银行账户表（整合010迁移）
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

-- ==================== 物流服务商表 ====================

CREATE TABLE IF NOT EXISTS public.logistics_suppliers (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- forwarder, carrier, courier, customs_broker
    contact TEXT,
    email TEXT,
    phone TEXT,
    website TEXT,
    services TEXT[] DEFAULT '{}', -- 提供的服务
    routes TEXT[] DEFAULT '{}', -- 覆盖路线
    rating DECIMAL(3, 2) DEFAULT 0, -- 服务评级
    is_active BOOLEAN DEFAULT true,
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

-- 物流服务商表索引
CREATE INDEX IF NOT EXISTS idx_logistics_suppliers_type ON public.logistics_suppliers(type);
CREATE INDEX IF NOT EXISTS idx_logistics_suppliers_is_active ON public.logistics_suppliers(is_active);
CREATE INDEX IF NOT EXISTS idx_logistics_suppliers_rating ON public.logistics_suppliers(rating DESC);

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

COMMENT ON TABLE public.logistics_suppliers IS '物流服务商表，包含货代、承运人、快递、报关行等';
COMMENT ON COLUMN public.logistics_suppliers.type IS '服务商类型：forwarder(货代)、carrier(承运人)、courier(快递)、customs_broker(报关行)';
COMMENT ON COLUMN public.logistics_suppliers.services IS '提供的服务列表';
COMMENT ON COLUMN public.logistics_suppliers.routes IS '覆盖的运输路线';
