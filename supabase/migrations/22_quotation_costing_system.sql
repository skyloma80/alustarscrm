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
