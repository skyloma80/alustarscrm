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
