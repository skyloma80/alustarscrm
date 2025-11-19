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
