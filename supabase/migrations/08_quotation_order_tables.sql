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
