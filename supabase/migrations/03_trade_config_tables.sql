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
