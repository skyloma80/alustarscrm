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
