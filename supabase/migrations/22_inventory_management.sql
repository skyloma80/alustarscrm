-- ==================== 库存管理系统 ====================
-- 用于管理采购备货库存和成本分配
-- 创建时间：2024-11-17

-- 1. 库存主表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
    
    -- 库存信息
    available_quantity DECIMAL(15, 4) DEFAULT 0,  -- 可用数量
    reserved_quantity DECIMAL(15, 4) DEFAULT 0,   -- 已预留数量
    total_quantity DECIMAL(15, 4) DEFAULT 0,      -- 总数量
    
    -- 成本信息
    weighted_avg_cost DECIMAL(18, 4),  -- 加权平均成本
    currency TEXT DEFAULT 'CNY',
    
    -- 库存位置
    warehouse_location TEXT,
    
    -- 元数据
    last_inbound_date TIMESTAMPTZ,  -- 最后入库时间
    last_outbound_date TIMESTAMPTZ, -- 最后出库时间
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(product_id)
);

-- 2. 库存批次表（FIFO成本核算）
-- =====================================================
CREATE TABLE IF NOT EXISTS public.inventory_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
    
    -- 批次信息
    batch_number TEXT,  -- 批次号
    source_type TEXT NOT NULL,  -- 来源类型：PO-采购订单, PRODUCTION-生产, TRANSFER-调拨, ADJUSTMENT-调整
    source_reference_id UUID,   -- 来源单据ID（如PO ID）
    
    -- 数量信息
    initial_quantity DECIMAL(15, 4) NOT NULL,    -- 初始数量
    remaining_quantity DECIMAL(15, 4) NOT NULL,  -- 剩余数量
    allocated_quantity DECIMAL(15, 4) DEFAULT 0, -- 已分配数量
    
    -- 成本信息
    unit_cost DECIMAL(18, 4) NOT NULL,  -- 单位成本
    total_cost DECIMAL(18, 4),          -- 总成本
    currency TEXT DEFAULT 'CNY',
    
    -- 批次状态
    status TEXT DEFAULT 'ACTIVE',  -- ACTIVE-活跃, DEPLETED-用尽, EXPIRED-过期
    
    -- 时间信息
    inbound_date TIMESTAMPTZ DEFAULT NOW(),  -- 入库日期
    expiry_date TIMESTAMPTZ,                 -- 过期日期（如有）
    
    -- 备注
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 库存分配记录表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.inventory_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID REFERENCES inventory_batches(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
    
    -- 分配信息
    allocation_type TEXT NOT NULL,  -- ORDER-订单, RESERVE-预留, TRANSFER-调拨
    reference_type TEXT,            -- 引用类型：COST_BUDGET_ITEM, SALES_ORDER, etc.
    reference_id UUID,              -- 引用ID（如费用预算项ID）
    
    -- 数量和成本
    allocated_quantity DECIMAL(15, 4) NOT NULL,
    unit_cost DECIMAL(18, 4) NOT NULL,
    total_cost DECIMAL(18, 4),
    currency TEXT DEFAULT 'CNY',
    
    -- 状态
    status TEXT DEFAULT 'ALLOCATED',  -- ALLOCATED-已分配, CONSUMED-已消耗, RELEASED-已释放
    
    -- 时间
    allocated_at TIMESTAMPTZ DEFAULT NOW(),
    consumed_at TIMESTAMPTZ,
    
    -- 备注
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 库存事务日志表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.inventory_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
    batch_id UUID REFERENCES inventory_batches(id),
    
    -- 事务信息
    transaction_type TEXT NOT NULL,  -- INBOUND-入库, OUTBOUND-出库, ADJUSTMENT-调整, TRANSFER-调拨
    quantity DECIMAL(15, 4) NOT NULL,  -- 数量（正数=入库，负数=出库）
    
    -- 成本信息
    unit_cost DECIMAL(18, 4),
    total_cost DECIMAL(18, 4),
    currency TEXT DEFAULT 'CNY',
    
    -- 来源/目的
    source_type TEXT,
    source_id UUID,
    destination_type TEXT,
    destination_id UUID,
    
    -- 引用单据
    reference_number TEXT,
    
    -- 事务前后库存
    quantity_before DECIMAL(15, 4),
    quantity_after DECIMAL(15, 4),
    
    -- 操作信息
    operator_id UUID,
    notes TEXT,
    
    transaction_date TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 索引
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_batches_product ON inventory_batches(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_batches_status ON inventory_batches(status);
CREATE INDEX IF NOT EXISTS idx_inventory_batches_source ON inventory_batches(source_type, source_reference_id);
CREATE INDEX IF NOT EXISTS idx_inventory_allocations_batch ON inventory_allocations(batch_id);
CREATE INDEX IF NOT EXISTS idx_inventory_allocations_reference ON inventory_allocations(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_product ON inventory_transactions(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_batch ON inventory_transactions(batch_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_date ON inventory_transactions(transaction_date);

-- 6. 触发器：自动更新updated_at
-- =====================================================
CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_batches_updated_at BEFORE UPDATE ON inventory_batches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_allocations_updated_at BEFORE UPDATE ON inventory_allocations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 7. 入库单表（收货单）
-- =====================================================
CREATE TABLE IF NOT EXISTS public.inventory_receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number TEXT UNIQUE NOT NULL,  -- 入库单号
    
    -- 来源信息
    source_type TEXT NOT NULL,  -- PO-采购订单, PRODUCTION-生产, TRANSFER-调拨, RETURN-退货, ADJUSTMENT-调整
    source_reference_id UUID,   -- 来源单据ID（如PO ID）
    source_reference_number TEXT,  -- 来源单据号
    
    -- 入库信息
    receipt_date DATE NOT NULL DEFAULT CURRENT_DATE,  -- 入库日期
    warehouse_location TEXT,
    
    -- 状态
    status TEXT DEFAULT 'DRAFT',  -- DRAFT-草稿, CONFIRMED-已确认, CANCELLED-已取消
    
    -- 操作人
    created_by UUID,
    confirmed_by UUID,
    confirmed_at TIMESTAMPTZ,
    
    -- 备注
    notes TEXT,
    attachments JSONB,  -- 附件（如送货单照片）
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. 入库单明细表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.inventory_receipt_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_id UUID REFERENCES inventory_receipts(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
    
    -- 数量信息
    ordered_quantity DECIMAL(15, 4),     -- 订单数量（PO数量）
    received_quantity DECIMAL(15, 4) NOT NULL,  -- 实际收货数量
    accepted_quantity DECIMAL(15, 4),    -- 验收合格数量
    rejected_quantity DECIMAL(15, 4),    -- 拒收数量
    
    -- 成本信息
    unit_cost DECIMAL(18, 4) NOT NULL,
    total_cost DECIMAL(18, 4),
    currency TEXT DEFAULT 'CNY',
    
    -- 质检信息
    quality_status TEXT,  -- PASS-合格, FAIL-不合格, PENDING-待检
    quality_notes TEXT,
    
    -- 批次信息（入库后生成）
    batch_id UUID REFERENCES inventory_batches(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. 函数：从入库单创建库存批次（手动确认入库）
-- =====================================================
CREATE OR REPLACE FUNCTION create_inventory_from_receipt()
RETURNS TRIGGER AS $$
DECLARE
    v_item RECORD;
    v_batch_id UUID;
    v_inventory_exists BOOLEAN;
BEGIN
    -- 只在入库单确认时处理
    IF NEW.status = 'CONFIRMED' AND (OLD.status IS NULL OR OLD.status != 'CONFIRMED') THEN
        -- 遍历入库单明细项目
        FOR v_item IN 
            SELECT 
                iri.id as receipt_item_id,
                iri.product_id, 
                iri.accepted_quantity,  -- 使用验收合格数量
                iri.unit_cost, 
                iri.currency
            FROM inventory_receipt_items iri
            WHERE iri.receipt_id = NEW.id
            AND iri.accepted_quantity > 0  -- 只处理有合格数量的
        LOOP
            -- 创建库存批次
            INSERT INTO inventory_batches (
                product_id,
                batch_number,
                source_type,
                source_reference_id,
                initial_quantity,
                remaining_quantity,
                unit_cost,
                total_cost,
                currency,
                status
            ) VALUES (
                v_item.product_id,
                NEW.receipt_number || '-' || v_item.product_id::TEXT,
                NEW.source_type,  -- 使用入库单的来源类型
                NEW.id,  -- 入库单ID
                v_item.accepted_quantity,
                v_item.accepted_quantity,  -- 初始时全部可用
                v_item.unit_cost,
                v_item.accepted_quantity * v_item.unit_cost,
                v_item.currency,
                'ACTIVE'
            ) RETURNING id INTO v_batch_id;
            
            -- 更新入库单明细的batch_id
            UPDATE inventory_receipt_items
            SET batch_id = v_batch_id
            WHERE id = v_item.receipt_item_id;
            
            -- 更新或创建库存主记录
            SELECT EXISTS(SELECT 1 FROM inventory WHERE product_id = v_item.product_id) INTO v_inventory_exists;
            
            IF v_inventory_exists THEN
                -- 更新现有库存（加权平均成本）
                UPDATE inventory
                SET 
                    total_quantity = total_quantity + v_item.accepted_quantity,
                    available_quantity = available_quantity + v_item.accepted_quantity,
                    weighted_avg_cost = (
                        (weighted_avg_cost * total_quantity + v_item.unit_cost * v_item.accepted_quantity) / 
                        (total_quantity + v_item.accepted_quantity)
                    ),
                    last_inbound_date = NEW.receipt_date,
                    updated_at = NOW()
                WHERE product_id = v_item.product_id;
            ELSE
                -- 创建新库存记录
                INSERT INTO inventory (
                    product_id,
                    total_quantity,
                    available_quantity,
                    weighted_avg_cost,
                    currency,
                    last_inbound_date
                ) VALUES (
                    v_item.product_id,
                    v_item.accepted_quantity,
                    v_item.accepted_quantity,
                    v_item.unit_cost,
                    v_item.currency,
                    NEW.receipt_date
                );
            END IF;
            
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
                reference_number,
                quantity_before,
                quantity_after,
                notes
            )
            SELECT 
                v_item.product_id,
                v_batch_id,
                'INBOUND',
                v_item.accepted_quantity,
                v_item.unit_cost,
                v_item.accepted_quantity * v_item.unit_cost,
                v_item.currency,
                NEW.source_type,
                NEW.source_reference_id,
                NEW.receipt_number,
                COALESCE((SELECT total_quantity FROM inventory WHERE product_id = v_item.product_id), 0) - v_item.accepted_quantity,
                COALESCE((SELECT total_quantity FROM inventory WHERE product_id = v_item.product_id), 0),
                '入库单确认入库：' || NEW.source_reference_number;
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 绑定触发器到入库单表
DROP TRIGGER IF EXISTS trg_create_inventory_from_receipt ON inventory_receipts;
CREATE TRIGGER trg_create_inventory_from_receipt
AFTER INSERT OR UPDATE ON inventory_receipts
FOR EACH ROW
EXECUTE FUNCTION create_inventory_from_receipt();

-- 更新触发器
CREATE TRIGGER update_inventory_receipts_updated_at BEFORE UPDATE ON inventory_receipts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_receipt_items_updated_at BEFORE UPDATE ON inventory_receipt_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 索引
CREATE INDEX IF NOT EXISTS idx_inventory_receipts_source ON inventory_receipts(source_type, source_reference_id);
CREATE INDEX IF NOT EXISTS idx_inventory_receipts_status ON inventory_receipts(status);
CREATE INDEX IF NOT EXISTS idx_inventory_receipts_date ON inventory_receipts(receipt_date);
CREATE INDEX IF NOT EXISTS idx_inventory_receipt_items_receipt ON inventory_receipt_items(receipt_id);
CREATE INDEX IF NOT EXISTS idx_inventory_receipt_items_product ON inventory_receipt_items(product_id);

-- 10. 注释
-- =====================================================
COMMENT ON TABLE inventory IS '库存主表：跟踪产品库存总量和加权平均成本';
COMMENT ON TABLE inventory_batches IS '库存批次表：FIFO成本核算，跟踪每个批次的成本';
COMMENT ON TABLE inventory_allocations IS '库存分配记录：跟踪库存被哪些订单/预算使用';
COMMENT ON TABLE inventory_transactions IS '库存事务日志：完整的库存变动历史';
COMMENT ON TABLE inventory_receipts IS '入库单（收货单）：记录货物到达和入库操作';
COMMENT ON TABLE inventory_receipt_items IS '入库单明细：记录每个产品的收货和验收数量';

COMMENT ON COLUMN inventory.weighted_avg_cost IS '加权平均成本：用于快速获取平均成本';
COMMENT ON COLUMN inventory_batches.source_type IS '来源类型：PO-采购, PRODUCTION-生产, TRANSFER-调拨';
COMMENT ON COLUMN inventory_allocations.reference_type IS '引用类型：COST_BUDGET_ITEM-费用预算项, SALES_ORDER-销售订单';
COMMENT ON COLUMN inventory_receipts.source_type IS '来源类型：PO-采购订单, PRODUCTION-生产, TRANSFER-调拨, RETURN-退货, ADJUSTMENT-调整';
COMMENT ON COLUMN inventory_receipt_items.ordered_quantity IS '订单数量（PO数量）：便于对比实际收货';
COMMENT ON COLUMN inventory_receipt_items.received_quantity IS '实际收货数量：供应商实际发货数';
COMMENT ON COLUMN inventory_receipt_items.accepted_quantity IS '验收合格数量：质检后的合格数量，用于入库';
COMMENT ON COLUMN inventory_receipt_items.rejected_quantity IS '拒收数量：质检不合格或其他原因拒收的数量';
