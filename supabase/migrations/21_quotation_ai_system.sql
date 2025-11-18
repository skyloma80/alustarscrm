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
