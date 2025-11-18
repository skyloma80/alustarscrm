-- =====================================================
-- 费用预算系统扩展 (Cost Budget System Extension)
-- =====================================================
-- 用途：扩展费用预算表，支持产品成本自动汇总和PO关联
-- 功能：添加必要字段、创建触发器、优化查询

-- 1. 扩展 cost_budgets 表
-- =====================================================
-- 添加项目关联和成本分类字段
ALTER TABLE cost_budgets
ADD COLUMN IF NOT EXISTS is_default BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS product_cost DECIMAL(18, 4) DEFAULT 0,
ADD COLUMN IF NOT EXISTS other_costs DECIMAL(18, 4) DEFAULT 0,
ADD COLUMN IF NOT EXISTS loading_port VARCHAR(200),
ADD COLUMN IF NOT EXISTS destination_port VARCHAR(200),
ADD COLUMN IF NOT EXISTS estimated_weight DECIMAL(15, 4),
ADD COLUMN IF NOT EXISTS estimated_volume DECIMAL(15, 4),
ADD COLUMN IF NOT EXISTS cargo_value DECIMAL(18, 4);

-- 添加索引
CREATE INDEX IF NOT EXISTS idx_cost_budgets_project_default 
ON cost_budgets(project_id, is_default) 
WHERE is_default = true;

-- 添加注释
COMMENT ON COLUMN cost_budgets.is_default IS '是否为项目默认费用预算';
COMMENT ON COLUMN cost_budgets.product_cost IS '产品成本总计（从PO自动汇总）';
COMMENT ON COLUMN cost_budgets.other_costs IS '其他费用总计（物流、质检等）';

-- 2. 扩展 cost_budget_items 表
-- =====================================================
-- 添加产品成本特殊处理字段
ALTER TABLE cost_budget_items
ADD COLUMN IF NOT EXISTS is_product_cost BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS source_type VARCHAR(50) DEFAULT 'MANUAL',
ADD COLUMN IF NOT EXISTS source_reference_id UUID,
ADD COLUMN IF NOT EXISTS po_list JSONB,
ADD COLUMN IF NOT EXISTS estimated_amount DECIMAL(18, 4),
ADD COLUMN IF NOT EXISTS quoted_amount DECIMAL(18, 4),
ADD COLUMN IF NOT EXISTS confirmed_amount DECIMAL(18, 4),
ADD COLUMN IF NOT EXISTS reference_source TEXT,

-- 产品信息冗余字段（避免JOIN查询）
ADD COLUMN IF NOT EXISTS product_id TEXT,
ADD COLUMN IF NOT EXISTS product_name VARCHAR(500),
ADD COLUMN IF NOT EXISTS product_name_cn VARCHAR(500),
ADD COLUMN IF NOT EXISTS sku VARCHAR(200),
ADD COLUMN IF NOT EXISTS part_number VARCHAR(200),
ADD COLUMN IF NOT EXISTS supplier_id TEXT,
ADD COLUMN IF NOT EXISTS supplier_name VARCHAR(500);

-- 添加索引
CREATE INDEX IF NOT EXISTS idx_cost_budget_items_product_cost 
ON cost_budget_items(budget_id, is_product_cost) 
WHERE is_product_cost = true;

CREATE INDEX IF NOT EXISTS idx_cost_budget_items_source 
ON cost_budget_items(source_type, source_reference_id);

CREATE INDEX IF NOT EXISTS idx_cost_budget_items_product_id 
ON cost_budget_items(product_id) 
WHERE product_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_cost_budget_items_sku 
ON cost_budget_items(sku) 
WHERE sku IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_cost_budget_items_supplier_id 
ON cost_budget_items(supplier_id) 
WHERE supplier_id IS NOT NULL;

-- 添加注释
COMMENT ON COLUMN cost_budget_items.is_product_cost IS '是否为产品成本项（PO自动汇总）';
COMMENT ON COLUMN cost_budget_items.source_type IS '数据来源：PO-采购订单, MANUAL-手动, AI_ESTIMATE-AI估算, INQUIRY-询价, HISTORICAL-历史';
COMMENT ON COLUMN cost_budget_items.source_reference_id IS '来源引用ID（如PO ID）';
COMMENT ON COLUMN cost_budget_items.po_list IS '关联的PO订单列表（JSONB格式）';
COMMENT ON COLUMN cost_budget_items.estimated_amount IS 'AI或历史数据估算金额';
COMMENT ON COLUMN cost_budget_items.quoted_amount IS '询价报价金额';
COMMENT ON COLUMN cost_budget_items.confirmed_amount IS '最终确认金额';

-- 产品信息字段注释
COMMENT ON COLUMN cost_budget_items.product_id IS '产品ID（冗余字段，避免JOIN）';
COMMENT ON COLUMN cost_budget_items.product_name IS '产品名称（冗余字段）';
COMMENT ON COLUMN cost_budget_items.product_name_cn IS '产品中文名称（冗余字段）';
COMMENT ON COLUMN cost_budget_items.sku IS '产品SKU（冗余字段）';
COMMENT ON COLUMN cost_budget_items.part_number IS '产品型号/零件号（冗余字段）';
COMMENT ON COLUMN cost_budget_items.supplier_id IS '供应商ID（冗余字段）';
COMMENT ON COLUMN cost_budget_items.supplier_name IS '供应商名称（冗余字段）';

-- 3. 创建触发器函数：PO状态变化时自动更新产品成本
-- =====================================================
CREATE OR REPLACE FUNCTION update_product_cost_from_po()
RETURNS TRIGGER AS $$
DECLARE
  v_project_id UUID;
BEGIN
  -- 获取项目ID
  v_project_id := COALESCE(NEW.project_id, OLD.project_id);
  
  IF v_project_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- 更新费用预算中的产品成本项
  UPDATE cost_budget_items cbi
  SET 
    confirmed_amount = (
      SELECT COALESCE(SUM(grand_total), 0)
      FROM purchase_orders po
      WHERE po.project_id = v_project_id
        AND po.status IN ('DRAFT', 'CONFIRMED', 'COMPLETED')
    ),
    po_list = (
      SELECT jsonb_agg(
        jsonb_build_object(
          'po_id', po.id,
          'po_number', po.po_number,
          'supplier_id', po.supplier_id,
          'supplier_name', s.name,
          'total_amount', po.grand_total,
          'status', po.status,
          'created_at', po.created_at
        )
      )
      FROM purchase_orders po
      LEFT JOIN suppliers s ON s.id = po.supplier_id
      WHERE po.project_id = v_project_id
        AND po.status IN ('DRAFT', 'CONFIRMED', 'COMPLETED')
    ),
    source_type = 'PO',
    status = CASE 
      WHEN EXISTS (
        SELECT 1 FROM purchase_orders 
        WHERE project_id = v_project_id 
          AND status IN ('CONFIRMED', 'COMPLETED')
      ) THEN 'CONFIRMED'
      WHEN EXISTS (
        SELECT 1 FROM purchase_orders 
        WHERE project_id = v_project_id 
          AND status = 'DRAFT'
      ) THEN 'ESTIMATED'
      ELSE 'PENDING'
    END,
    updated_at = NOW()
  WHERE cbi.is_product_cost = true
    AND cbi.budget_id IN (
      SELECT id FROM cost_budgets 
      WHERE project_id = v_project_id
    );
  
  -- 更新费用预算总计
  UPDATE cost_budgets cb
  SET 
    product_cost = (
      SELECT COALESCE(SUM(confirmed_amount), 0)
      FROM cost_budget_items
      WHERE budget_id = cb.id AND is_product_cost = true
    ),
    other_costs = (
      SELECT COALESCE(SUM(COALESCE(confirmed_amount, estimated_amount, 0)), 0)
      FROM cost_budget_items
      WHERE budget_id = cb.id AND is_product_cost = false
    ),
    total_cost = (
      SELECT COALESCE(SUM(COALESCE(confirmed_amount, estimated_amount, 0)), 0)
      FROM cost_budget_items
      WHERE budget_id = cb.id
    ),
    updated_at = NOW()
  WHERE cb.project_id = v_project_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 绑定触发器到 purchase_orders 表
DROP TRIGGER IF EXISTS trg_update_product_cost ON purchase_orders;
CREATE TRIGGER trg_update_product_cost
AFTER INSERT OR UPDATE OF status, grand_total, project_id ON purchase_orders
FOR EACH ROW
EXECUTE FUNCTION update_product_cost_from_po();

-- 删除 purchase_orders 时也要更新
DROP TRIGGER IF EXISTS trg_delete_product_cost ON purchase_orders;
CREATE TRIGGER trg_delete_product_cost
AFTER DELETE ON purchase_orders
FOR EACH ROW
EXECUTE FUNCTION update_product_cost_from_po();

-- 4. 创建触发器函数：费用项变化时自动更新总计
-- =====================================================
CREATE OR REPLACE FUNCTION update_budget_totals()
RETURNS TRIGGER AS $$
DECLARE
  v_budget_id UUID;
BEGIN
  -- 获取预算ID
  v_budget_id := COALESCE(NEW.budget_id, OLD.budget_id);
  
  IF v_budget_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- 更新预算总计
  UPDATE cost_budgets
  SET 
    product_cost = (
      SELECT COALESCE(SUM(confirmed_amount), 0)
      FROM cost_budget_items
      WHERE budget_id = v_budget_id AND is_product_cost = true
    ),
    other_costs = (
      SELECT COALESCE(SUM(COALESCE(confirmed_amount, estimated_amount, 0)), 0)
      FROM cost_budget_items
      WHERE budget_id = v_budget_id AND is_product_cost = false
    ),
    total_cost = (
      SELECT COALESCE(SUM(COALESCE(confirmed_amount, estimated_amount, 0)), 0)
      FROM cost_budget_items
      WHERE budget_id = v_budget_id
    ),
    updated_at = NOW()
  WHERE id = v_budget_id;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- 绑定触发器到 cost_budget_items 表
DROP TRIGGER IF EXISTS trg_update_budget_totals ON cost_budget_items;
CREATE TRIGGER trg_update_budget_totals
AFTER INSERT OR UPDATE OR DELETE ON cost_budget_items
FOR EACH ROW
EXECUTE FUNCTION update_budget_totals();

-- 5. 创建视图：费用预算详情（包含PO明细）
-- =====================================================
CREATE OR REPLACE VIEW v_cost_budget_details AS
SELECT 
    cb.id as budget_id,
    cb.project_id,
    cb.version,
    cb.status as budget_status,
    cb.is_default,
    cb.incoterm,
    cb.loading_port,
    cb.destination_port,
    cb.product_cost,
    cb.other_costs,
    cb.total_cost,
    cb.currency,
    cb.exchange_rate,
    
    -- 费用明细
    cbi.id as item_id,
    cbi.item_code,
    cbi.item_name,
    cbi.category,
    cbi.is_product_cost,
    cbi.estimated_amount,
    cbi.quoted_amount,
    cbi.confirmed_amount,
    cbi.status as item_status,
    cbi.source_type,
    cbi.po_list,
    
    -- 统计信息
    (SELECT COUNT(*) FROM cost_budget_items WHERE budget_id = cb.id) as total_items,
    (SELECT COUNT(*) FROM cost_budget_items WHERE budget_id = cb.id AND is_product_cost = true) as product_items,
    (SELECT COUNT(*) FROM cost_budget_items WHERE budget_id = cb.id AND status = 'CONFIRMED') as confirmed_items,
    
    cb.created_at,
    cb.updated_at
FROM cost_budgets cb
LEFT JOIN cost_budget_items cbi ON cb.id = cbi.budget_id;

-- 6. 添加约束和默认值
-- =====================================================
-- 确保每个项目只有一个默认预算（通过部分唯一索引实现）
CREATE UNIQUE INDEX IF NOT EXISTS idx_cost_budgets_one_default_per_project
ON cost_budgets(project_id)
WHERE is_default = true;

-- 7. 数据迁移：标记产品成本项
-- =====================================================
-- 将现有的 PRODUCT_COST 项标记为产品成本
UPDATE cost_budget_items
SET 
  is_product_cost = true,
  source_type = 'PO'
WHERE item_code = 'PRODUCT_COST'
  AND is_product_cost IS NULL;

-- 8. 创建帮助函数：获取项目费用预算汇总
-- =====================================================
CREATE OR REPLACE FUNCTION get_project_cost_summary(p_project_id UUID)
RETURNS TABLE (
  budget_id UUID,
  version INTEGER,
  incoterm VARCHAR(20),
  product_cost DECIMAL(18, 4),
  other_costs DECIMAL(18, 4),
  total_cost DECIMAL(18, 4),
  po_count INTEGER,
  confirmed_items INTEGER,
  total_items INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cb.id as budget_id,
    cb.version,
    cb.incoterm,
    cb.product_cost,
    cb.other_costs,
    cb.total_cost,
    COALESCE(jsonb_array_length(
      (SELECT po_list FROM cost_budget_items 
       WHERE budget_id = cb.id AND is_product_cost = true 
       LIMIT 1)
    ), 0)::INTEGER as po_count,
    (SELECT COUNT(*)::INTEGER FROM cost_budget_items 
     WHERE budget_id = cb.id AND status = 'CONFIRMED') as confirmed_items,
    (SELECT COUNT(*)::INTEGER FROM cost_budget_items 
     WHERE budget_id = cb.id) as total_items
  FROM cost_budgets cb
  WHERE cb.project_id = p_project_id
  ORDER BY cb.version DESC;
END;
$$ LANGUAGE plpgsql;

-- 添加注释
COMMENT ON FUNCTION get_project_cost_summary IS '获取项目的费用预算汇总信息';
COMMENT ON VIEW v_cost_budget_details IS '费用预算详情视图（包含PO明细）';

-- 完成标记
-- =====================================================
-- 迁移已完成 (Supabase会自动跟踪迁移状态)
