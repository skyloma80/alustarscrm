-- ==================== 扩展费用预算支持库存成本 ====================
-- 创建时间：2024-11-17
-- 目的：支持产品成本从库存分配，而不仅仅从PO

-- 1. 扩展 cost_budget_items 表
-- =====================================================
ALTER TABLE cost_budget_items
ADD COLUMN IF NOT EXISTS cost_source TEXT DEFAULT 'PO',  -- 成本来源：PO-采购订单, INVENTORY-库存, MANUAL-手动, MIXED-混合
ADD COLUMN IF NOT EXISTS inventory_allocations JSONB,    -- 库存分配列表
ADD COLUMN IF NOT EXISTS cost_breakdown JSONB;           -- 成本明细分解

-- 添加注释
COMMENT ON COLUMN cost_budget_items.cost_source IS '成本来源：PO-采购订单, INVENTORY-库存, MANUAL-手动录入, MIXED-混合（PO+库存）';
COMMENT ON COLUMN cost_budget_items.inventory_allocations IS '库存分配列表 [{batch_id, quantity, unit_cost, total_cost}]';
COMMENT ON COLUMN cost_budget_items.cost_breakdown IS '成本明细分解 {po_cost, inventory_cost, manual_cost}';

-- 2. 创建视图：产品库存可用性
-- =====================================================
CREATE OR REPLACE VIEW product_inventory_availability AS
SELECT 
    p.id as product_id,
    p.sku,
    p.name,
    p.name_cn,
    
    -- 库存总览
    COALESCE(i.total_quantity, 0) as total_quantity,
    COALESCE(i.available_quantity, 0) as available_quantity,
    COALESCE(i.reserved_quantity, 0) as reserved_quantity,
    i.weighted_avg_cost,
    i.currency as inventory_currency,
    
    -- 批次信息
    (
        SELECT jsonb_agg(
            jsonb_build_object(
                'batch_id', ib.id,
                'batch_number', ib.batch_number,
                'remaining_quantity', ib.remaining_quantity,
                'unit_cost', ib.unit_cost,
                'total_cost', ib.remaining_quantity * ib.unit_cost,
                'currency', ib.currency,
                'source_type', ib.source_type,
                'source_reference_id', ib.source_reference_id,
                'inbound_date', ib.inbound_date,
                'status', ib.status
            ) ORDER BY ib.inbound_date ASC  -- FIFO排序
        )
        FROM inventory_batches ib
        WHERE ib.product_id = p.id 
        AND ib.status = 'ACTIVE'
        AND ib.remaining_quantity > 0
    ) as available_batches,
    
    -- 最早批次成本（FIFO）
    (
        SELECT ib.unit_cost
        FROM inventory_batches ib
        WHERE ib.product_id = p.id 
        AND ib.status = 'ACTIVE'
        AND ib.remaining_quantity > 0
        ORDER BY ib.inbound_date ASC
        LIMIT 1
    ) as fifo_cost,
    
    -- 产品信息
    p.unit,
    p.moq,
    p.price_with_tax,
    p.supplier_id
    
FROM products p
LEFT JOIN inventory i ON p.id = i.product_id;

COMMENT ON VIEW product_inventory_availability IS '产品库存可用性视图：展示产品的库存情况和可用批次';

-- 3. 函数：从库存分配产品（FIFO）
-- =====================================================
CREATE OR REPLACE FUNCTION allocate_from_inventory(
    p_product_id UUID,
    p_required_quantity DECIMAL,
    p_reference_type TEXT,
    p_reference_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_allocation_result JSONB = '[]'::JSONB;
    v_remaining_quantity DECIMAL = p_required_quantity;
    v_batch RECORD;
    v_allocated_qty DECIMAL;
    v_allocation_id UUID;
BEGIN
    -- 按FIFO顺序分配库存批次
    FOR v_batch IN 
        SELECT id, batch_number, remaining_quantity, unit_cost, currency
        FROM inventory_batches
        WHERE product_id = p_product_id
        AND status = 'ACTIVE'
        AND remaining_quantity > 0
        ORDER BY inbound_date ASC  -- FIFO
    LOOP
        EXIT WHEN v_remaining_quantity <= 0;
        
        -- 计算本批次分配数量
        v_allocated_qty = LEAST(v_batch.remaining_quantity, v_remaining_quantity);
        
        -- 创建分配记录
        INSERT INTO inventory_allocations (
            batch_id,
            product_id,
            allocation_type,
            reference_type,
            reference_id,
            allocated_quantity,
            unit_cost,
            total_cost,
            currency,
            status
        ) VALUES (
            v_batch.id,
            p_product_id,
            'ORDER',
            p_reference_type,
            p_reference_id,
            v_allocated_qty,
            v_batch.unit_cost,
            v_allocated_qty * v_batch.unit_cost,
            v_batch.currency,
            'ALLOCATED'
        ) RETURNING id INTO v_allocation_id;
        
        -- 更新批次剩余数量
        UPDATE inventory_batches
        SET 
            remaining_quantity = remaining_quantity - v_allocated_qty,
            allocated_quantity = allocated_quantity + v_allocated_qty,
            status = CASE 
                WHEN remaining_quantity - v_allocated_qty <= 0 THEN 'DEPLETED'
                ELSE 'ACTIVE'
            END,
            updated_at = NOW()
        WHERE id = v_batch.id;
        
        -- 更新库存预留数量
        UPDATE inventory
        SET 
            available_quantity = available_quantity - v_allocated_qty,
            reserved_quantity = reserved_quantity + v_allocated_qty,
            updated_at = NOW()
        WHERE product_id = p_product_id;
        
        -- 添加到结果
        v_allocation_result = v_allocation_result || jsonb_build_object(
            'allocation_id', v_allocation_id,
            'batch_id', v_batch.id,
            'batch_number', v_batch.batch_number,
            'quantity', v_allocated_qty,
            'unit_cost', v_batch.unit_cost,
            'total_cost', v_allocated_qty * v_batch.unit_cost,
            'currency', v_batch.currency
        );
        
        -- 记录库存事务
        INSERT INTO inventory_transactions (
            product_id,
            batch_id,
            transaction_type,
            quantity,
            unit_cost,
            total_cost,
            currency,
            source_type,
            source_id,
            destination_type,
            destination_id,
            notes
        ) VALUES (
            p_product_id,
            v_batch.id,
            'OUTBOUND',
            -v_allocated_qty,  -- 负数表示出库
            v_batch.unit_cost,
            -(v_allocated_qty * v_batch.unit_cost),
            v_batch.currency,
            'INVENTORY',
            v_batch.id,
            p_reference_type,
            p_reference_id,
            '库存分配到' || p_reference_type
        );
        
        v_remaining_quantity = v_remaining_quantity - v_allocated_qty;
    END LOOP;
    
    -- 返回分配结果
    RETURN jsonb_build_object(
        'success', v_remaining_quantity = 0,
        'allocated_quantity', p_required_quantity - v_remaining_quantity,
        'remaining_quantity', v_remaining_quantity,
        'allocations', v_allocation_result
    );
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION allocate_from_inventory IS '从库存分配产品（FIFO原则）：自动选择最早批次';

-- 4. 函数：释放库存分配
-- =====================================================
CREATE OR REPLACE FUNCTION release_inventory_allocation(
    p_allocation_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
    v_allocation RECORD;
BEGIN
    -- 获取分配记录
    SELECT * INTO v_allocation
    FROM inventory_allocations
    WHERE id = p_allocation_id;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- 更新批次数量
    UPDATE inventory_batches
    SET 
        remaining_quantity = remaining_quantity + v_allocation.allocated_quantity,
        allocated_quantity = allocated_quantity - v_allocation.allocated_quantity,
        status = 'ACTIVE',
        updated_at = NOW()
    WHERE id = v_allocation.batch_id;
    
    -- 更新库存数量
    UPDATE inventory
    SET 
        available_quantity = available_quantity + v_allocation.allocated_quantity,
        reserved_quantity = reserved_quantity - v_allocation.allocated_quantity,
        updated_at = NOW()
    WHERE product_id = v_allocation.product_id;
    
    -- 更新分配状态
    UPDATE inventory_allocations
    SET 
        status = 'RELEASED',
        updated_at = NOW()
    WHERE id = p_allocation_id;
    
    -- 记录事务
    INSERT INTO inventory_transactions (
        product_id,
        batch_id,
        transaction_type,
        quantity,
        unit_cost,
        total_cost,
        currency,
        notes
    ) VALUES (
        v_allocation.product_id,
        v_allocation.batch_id,
        'ADJUSTMENT',
        v_allocation.allocated_quantity,
        v_allocation.unit_cost,
        v_allocation.total_cost,
        v_allocation.currency,
        '释放库存分配 #' || p_allocation_id::TEXT
    );
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION release_inventory_allocation IS '释放库存分配：将已分配的库存返还到可用库存';

-- 5. 函数：获取项目产品库存
-- =====================================================
CREATE OR REPLACE FUNCTION get_project_product_inventory(
    p_project_id UUID
)
RETURNS TABLE (
    product_id UUID,
    sku TEXT,
    name TEXT,
    name_cn TEXT,
    total_quantity DECIMAL,
    available_quantity DECIMAL,
    reserved_quantity DECIMAL,
    weighted_avg_cost DECIMAL,
    inventory_currency TEXT,
    available_batches JSONB,
    fifo_cost DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        piv.product_id,
        piv.sku,
        piv.name,
        piv.name_cn,
        piv.total_quantity,
        piv.available_quantity,
        piv.reserved_quantity,
        piv.weighted_avg_cost,
        piv.inventory_currency,
        piv.available_batches,
        piv.fifo_cost
    FROM product_inventory_availability piv
    WHERE piv.product_id IN (
        SELECT pp.product_id
        FROM products_projects pp
        WHERE pp.project_id = p_project_id
    )
    AND piv.available_quantity > 0  -- 只显示有可用库存的产品
    ORDER BY piv.name;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_project_product_inventory IS '获取项目关联产品的库存信息';
