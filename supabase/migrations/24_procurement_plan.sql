-- ==================== 采购计划系统 ====================
-- 用于记录RFQ比价结果和采购决策
-- 这是一个纯数据表，用于费用预算估算，不直接生成PO
-- 客户下单后，根据库存情况决定是否基于采购计划生成实际PO
-- 创建时间：2024-11-17

-- 1. 采购计划主表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.procurement_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- 基本信息
    plan_number TEXT UNIQUE NOT NULL,  -- 计划编号：PP-YYYYMMDD-001
    plan_name TEXT,                     -- 计划名称
    
    -- 关联信息
    project_id TEXT REFERENCES projects(id),  -- TEXT 类型匹配 projects.id
    rfq_id TEXT REFERENCES rfq_records(id),  -- TEXT 类型匹配 rfq_records.id
    cost_budget_id UUID,  -- 可能关联的费用预算
    
    -- 计划状态（注意：这不是业务状态，只是数据状态）
    plan_type TEXT DEFAULT 'STANDARD',  -- STANDARD-标准采购, URGENT-紧急采购, STOCK-备货采购
    
    -- 时间信息
    plan_date DATE DEFAULT CURRENT_DATE,  -- 计划日期
    expected_delivery_date DATE,          -- 预计交货日期
    
    -- 备注
    notes TEXT,
    
    -- 元数据
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 采购计划明细表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.procurement_plan_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID REFERENCES procurement_plans(id) ON DELETE CASCADE,
    
    -- 产品信息（冗余字段，避免JOIN）
    product_id TEXT REFERENCES products(id),  -- TEXT 类型匹配 products.id
    product_name TEXT,
    product_name_cn TEXT,
    sku TEXT,
    part_number TEXT,
    
    -- 需求数量
    required_quantity DECIMAL(15, 4) NOT NULL,  -- 需求数量
    planned_quantity DECIMAL(15, 4) NOT NULL,   -- 计划采购数量（可能含备货）
    
    -- 供应商选择（比价结果，冗余字段避免JOIN）
    selected_supplier_id TEXT REFERENCES suppliers(id),  -- TEXT 类型匹配 suppliers.id
    selected_supplier_name TEXT,
    
    -- 成本信息（比价后确定的价格）
    unit_cost DECIMAL(18, 4) NOT NULL,     -- 单位成本
    total_cost DECIMAL(18, 4),             -- 总成本
    currency TEXT DEFAULT 'CNY',
    
    -- 比价信息（保存所有报价）
    quotations JSONB,  -- [{supplier_id, supplier_name, unit_price, total_price, lead_time, notes}]
    
    -- 采购建议
    procurement_recommendation TEXT,  -- AI或人工的采购建议
    alternative_suppliers JSONB,       -- 备选供应商列表
    
    -- 实际执行情况
    po_generated BOOLEAN DEFAULT false,  -- 是否已生成PO
    po_id TEXT,  -- 关联的PO ID（如果已生成），TEXT 类型匹配 purchase_orders.id
    actual_ordered_quantity DECIMAL(15, 4),  -- 实际下单数量
    
    -- 库存检查
    current_stock DECIMAL(15, 4),  -- 当前库存（计划时的库存快照）
    stock_sufficient BOOLEAN,       -- 库存是否充足
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 采购计划执行记录表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.procurement_plan_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID REFERENCES procurement_plans(id) ON DELETE CASCADE,
    plan_item_id UUID REFERENCES procurement_plan_items(id),
    
    -- 执行决策
    execution_type TEXT NOT NULL,  -- USE_STOCK-使用库存, CREATE_PO-生成PO, PARTIAL-部分库存部分PO
    decision_reason TEXT,           -- 决策原因
    
    -- 库存使用
    stock_allocated_quantity DECIMAL(15, 4),  -- 从库存分配的数量
    stock_allocation_ids JSONB,               -- 库存分配记录IDs
    
    -- PO生成
    po_id TEXT REFERENCES purchase_orders(id),  -- TEXT 类型匹配 purchase_orders.id
    po_quantity DECIMAL(15, 4),
    
    -- 执行人和时间
    executed_by UUID,
    executed_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- 备注
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 视图：采购计划汇总
-- =====================================================
CREATE OR REPLACE VIEW procurement_plan_summary AS
SELECT 
    pp.id as plan_id,
    pp.plan_number,
    pp.plan_name,
    pp.plan_type,
    pp.plan_date,
    pp.project_id,
    
    -- 产品汇总
    COUNT(ppi.id) as product_count,
    SUM(ppi.planned_quantity) as total_planned_quantity,
    
    -- 成本汇总
    SUM(ppi.total_cost) as total_planned_cost,
    
    -- 执行情况
    COUNT(CASE WHEN ppi.po_generated = true THEN 1 END) as po_generated_count,
    COUNT(CASE WHEN ppi.stock_sufficient = true THEN 1 END) as stock_sufficient_count,
    
    -- 供应商统计
    COUNT(DISTINCT ppi.selected_supplier_id) as supplier_count,
    
    pp.created_at,
    pp.updated_at
    
FROM procurement_plans pp
LEFT JOIN procurement_plan_items ppi ON pp.id = ppi.plan_id
GROUP BY pp.id;

-- 5. 函数：从RFQ创建采购计划
-- =====================================================
CREATE OR REPLACE FUNCTION create_procurement_plan_from_rfq(
    p_rfq_id TEXT,  -- TEXT 类型匹配 rfq_records.id
    p_project_id TEXT DEFAULT NULL,  -- TEXT 类型匹配 projects.id
    p_plan_name TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_plan_id UUID;
    v_plan_number TEXT;
    v_rfq_record RECORD;
    v_item RECORD;
BEGIN
    -- 获取RFQ信息
    SELECT * INTO v_rfq_record
    FROM rfq_records
    WHERE id = p_rfq_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'RFQ not found: %', p_rfq_id;
    END IF;
    
    -- 生成计划编号
    v_plan_number := 'PP-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
                     LPAD(NEXTVAL('procurement_plan_seq')::TEXT, 3, '0');
    
    -- 创建采购计划
    INSERT INTO procurement_plans (
        plan_number,
        plan_name,
        project_id,
        rfq_id,
        plan_date,
        expected_delivery_date
    ) VALUES (
        v_plan_number,
        COALESCE(p_plan_name, 'RFQ ' || v_rfq_record.rfq_number || ' 采购计划'),
        COALESCE(p_project_id, v_rfq_record.project_id),
        p_rfq_id,
        CURRENT_DATE,
        v_rfq_record.required_by_date
    ) RETURNING id INTO v_plan_id;
    
    -- 从RFQ项目创建计划明细
    FOR v_item IN 
        SELECT 
            ri.product_id,
            ri.quantity as required_quantity,
            ri.quantity as planned_quantity,  -- 初始值等于需求数量
            p.name,
            p.sku
        FROM rfq_items ri
        JOIN products p ON ri.product_id = p.id
        WHERE ri.rfq_id = p_rfq_id
    LOOP
        -- 检查当前库存
        DECLARE
            v_current_stock DECIMAL(15, 4);
            v_stock_sufficient BOOLEAN;
        BEGIN
            SELECT COALESCE(available_quantity, 0)
            INTO v_current_stock
            FROM inventory
            WHERE product_id = v_item.product_id;
            
            v_stock_sufficient := v_current_stock >= v_item.required_quantity;
            
            INSERT INTO procurement_plan_items (
                plan_id,
                product_id,
                required_quantity,
                planned_quantity,
                current_stock,
                stock_sufficient,
                unit_cost,
                total_cost,
                currency
            ) VALUES (
                v_plan_id,
                v_item.product_id,
                v_item.required_quantity,
                v_item.planned_quantity,
                v_current_stock,
                v_stock_sufficient,
                0,  -- 待填入比价结果
                0,
                'CNY'
            );
        END;
    END LOOP;
    
    RETURN v_plan_id;
END;
$$ LANGUAGE plpgsql;

-- 6. 函数：更新采购计划的比价结果
-- =====================================================
CREATE OR REPLACE FUNCTION update_plan_item_quotation(
    p_plan_item_id UUID,
    p_selected_supplier_id UUID,
    p_unit_cost DECIMAL,
    p_quotations JSONB DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE procurement_plan_items
    SET 
        selected_supplier_id = p_selected_supplier_id,
        selected_supplier_name = (SELECT name FROM suppliers WHERE id = p_selected_supplier_id),
        unit_cost = p_unit_cost,
        total_cost = planned_quantity * p_unit_cost,
        quotations = COALESCE(p_quotations, quotations),
        updated_at = NOW()
    WHERE id = p_plan_item_id;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- 7. 函数：基于采购计划生成PO
-- =====================================================
CREATE OR REPLACE FUNCTION generate_po_from_plan(
    p_plan_id UUID,
    p_supplier_id UUID DEFAULT NULL,  -- 如果指定，只为该供应商生成PO
    p_execution_notes TEXT DEFAULT NULL
)
RETURNS UUID[] AS $$
DECLARE
    v_po_ids UUID[] := ARRAY[]::UUID[];
    v_supplier RECORD;
    v_po_id UUID;
    v_po_number TEXT;
    v_item RECORD;
BEGIN
    -- 按供应商分组生成PO
    FOR v_supplier IN 
        SELECT DISTINCT 
            selected_supplier_id,
            selected_supplier_name
        FROM procurement_plan_items
        WHERE plan_id = p_plan_id
        AND po_generated = false
        AND stock_sufficient = false  -- 只为库存不足的产品生成PO
        AND (p_supplier_id IS NULL OR selected_supplier_id = p_supplier_id)
    LOOP
        -- 生成PO编号
        v_po_number := 'PO-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
                       LPAD(NEXTVAL('po_number_seq')::TEXT, 4, '0');
        
        -- 创建PO
        INSERT INTO purchase_orders (
            po_number,
            supplier_id,
            status,
            order_date,
            notes
        ) VALUES (
            v_po_number,
            v_supplier.selected_supplier_id,
            'DRAFT',
            CURRENT_DATE,
            '从采购计划生成：' || (SELECT plan_number FROM procurement_plans WHERE id = p_plan_id)
        ) RETURNING id INTO v_po_id;
        
        -- 添加PO项目
        FOR v_item IN 
            SELECT *
            FROM procurement_plan_items
            WHERE plan_id = p_plan_id
            AND selected_supplier_id = v_supplier.selected_supplier_id
            AND po_generated = false
            AND stock_sufficient = false
        LOOP
            -- 插入PO项目
            INSERT INTO purchase_order_items (
                purchase_order_id,
                product_id,
                quantity,
                unit_cost,
                total_cost,
                currency
            ) VALUES (
                v_po_id,
                v_item.product_id,
                v_item.planned_quantity,
                v_item.unit_cost,
                v_item.total_cost,
                v_item.currency
            );
            
            -- 更新计划项状态
            UPDATE procurement_plan_items
            SET 
                po_generated = true,
                po_id = v_po_id,
                actual_ordered_quantity = v_item.planned_quantity,
                updated_at = NOW()
            WHERE id = v_item.id;
            
            -- 记录执行
            INSERT INTO procurement_plan_executions (
                plan_id,
                plan_item_id,
                execution_type,
                decision_reason,
                po_id,
                po_quantity,
                notes
            ) VALUES (
                p_plan_id,
                v_item.id,
                'CREATE_PO',
                '库存不足，生成采购订单',
                v_po_id,
                v_item.planned_quantity,
                p_execution_notes
            );
        END LOOP;
        
        v_po_ids := array_append(v_po_ids, v_po_id);
    END LOOP;
    
    RETURN v_po_ids;
END;
$$ LANGUAGE plpgsql;

-- 8. 序列
-- =====================================================
CREATE SEQUENCE IF NOT EXISTS procurement_plan_seq START 1;
CREATE SEQUENCE IF NOT EXISTS po_number_seq START 1;

-- 9. 索引
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_procurement_plans_project ON procurement_plans(project_id);
CREATE INDEX IF NOT EXISTS idx_procurement_plans_rfq ON procurement_plans(rfq_id);
CREATE INDEX IF NOT EXISTS idx_procurement_plans_date ON procurement_plans(plan_date);

CREATE INDEX IF NOT EXISTS idx_procurement_plan_items_plan ON procurement_plan_items(plan_id);
CREATE INDEX IF NOT EXISTS idx_procurement_plan_items_product ON procurement_plan_items(product_id);
CREATE INDEX IF NOT EXISTS idx_procurement_plan_items_supplier ON procurement_plan_items(selected_supplier_id);
CREATE INDEX IF NOT EXISTS idx_procurement_plan_items_po ON procurement_plan_items(po_id);

CREATE INDEX IF NOT EXISTS idx_procurement_plan_executions_plan ON procurement_plan_executions(plan_id);
CREATE INDEX IF NOT EXISTS idx_procurement_plan_executions_po ON procurement_plan_executions(po_id);

-- 10. 触发器
-- =====================================================
CREATE TRIGGER update_procurement_plans_updated_at BEFORE UPDATE ON procurement_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_procurement_plan_items_updated_at BEFORE UPDATE ON procurement_plan_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 11. 注释
-- =====================================================
COMMENT ON TABLE procurement_plans IS '采购计划主表：记录RFQ比价后的采购决策，用于费用预算估算';
COMMENT ON TABLE procurement_plan_items IS '采购计划明细：记录每个产品的比价结果、供应商选择和成本';
COMMENT ON TABLE procurement_plan_executions IS '采购计划执行记录：记录基于计划生成PO或使用库存的决策';

COMMENT ON COLUMN procurement_plans.plan_type IS '计划类型：STANDARD-标准采购, URGENT-紧急采购, STOCK-备货采购';
COMMENT ON COLUMN procurement_plan_items.required_quantity IS '需求数量：订单实际需要的数量';
COMMENT ON COLUMN procurement_plan_items.planned_quantity IS '计划采购数量：可能包含备货，大于等于需求数量';
COMMENT ON COLUMN procurement_plan_items.quotations IS '比价信息：保存所有供应商报价，便于后续参考';
COMMENT ON COLUMN procurement_plan_items.po_generated IS '是否已生成PO：客户下单后根据库存决定是否生成';
COMMENT ON COLUMN procurement_plan_items.stock_sufficient IS '库存是否充足：如果充足可以不生成PO';
COMMENT ON COLUMN procurement_plan_executions.execution_type IS '执行类型：USE_STOCK-使用库存, CREATE_PO-生成PO, PARTIAL-部分库存部分PO';
