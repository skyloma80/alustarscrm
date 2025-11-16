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
