-- 创建测试费用预算数据
-- 项目ID: 84728bf9-6ddb-4e8f-8e04-4ca41f9359d3

-- 1. 检查项目是否存在
DO $$
DECLARE
  v_project_id UUID := '84728bf9-6ddb-4e8f-8e04-4ca41f9359d3';
  v_budget_id UUID;
  v_user_id UUID;
BEGIN
  -- 获取第一个用户ID
  SELECT id INTO v_user_id FROM auth.users LIMIT 1;
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '没有找到用户，请先创建用户';
  END IF;

  -- 检查项目是否存在
  IF NOT EXISTS (SELECT 1 FROM projects WHERE id = v_project_id) THEN
    RAISE NOTICE '项目不存在，请使用正确的项目ID';
    RETURN;
  END IF;

  -- 检查是否已有费用预算
  IF EXISTS (SELECT 1 FROM cost_budgets WHERE project_id = v_project_id) THEN
    RAISE NOTICE '该项目已有费用预算';
    RETURN;
  END IF;

  -- 创建费用预算
  INSERT INTO cost_budgets (
    project_id,
    version,
    status,
    incoterm,
    loading_port,
    destination_port,
    transport_mode,
    container_type,
    estimated_weight,
    estimated_volume,
    cargo_value,
    exchange_rate,
    currency,
    created_by,
    is_default
  ) VALUES (
    v_project_id,
    1,
    'DRAFT',
    'FOB',
    'Shanghai/CNSHA',
    'Los Angeles/USLAX',
    'SEA',
    '40HQ',
    5000,
    65,
    45000,
    7.2,
    'USD',
    v_user_id,
    true
  ) RETURNING id INTO v_budget_id;

  RAISE NOTICE '费用预算创建成功，ID: %', v_budget_id;

  -- 创建费用明细项（FOB条款适用项）
  INSERT INTO cost_budget_items (
    budget_id,
    item_code,
    item_name,
    category,
    estimated_amount,
    status,
    is_product_cost,
    source_type
  ) VALUES
    -- 生产备货
    (v_budget_id, 'PRODUCT_COST', '产品成本', 'PRODUCTION', 0, 'PENDING', true, 'PO'),
    (v_budget_id, 'QC_INSPECTION', '质检费用', 'PRODUCTION', 8000, 'ESTIMATED', false, 'MANUAL'),
    (v_budget_id, 'CERTIFICATION', '产品认证费', 'PRODUCTION', 5000, 'ESTIMATED', false, 'MANUAL'),
    (v_budget_id, 'LABELING', '标签制作费', 'PRODUCTION', 2000, 'ESTIMATED', false, 'MANUAL'),
    
    -- 国内物流
    (v_budget_id, 'INLAND_FREIGHT', '国内运输费', 'DOMESTIC_LOGISTICS', 8000, 'ESTIMATED', false, 'MANUAL'),
    (v_budget_id, 'WAREHOUSE_FEE', '仓储费', 'DOMESTIC_LOGISTICS', 3000, 'ESTIMATED', false, 'MANUAL'),
    (v_budget_id, 'LOADING_FEE', '装柜费', 'DOMESTIC_LOGISTICS', 1500, 'ESTIMATED', false, 'MANUAL'),
    
    -- 报关清关
    (v_budget_id, 'CUSTOMS_EXPORT', '出口报关费', 'EXPORT_CLEARANCE', 1200, 'ESTIMATED', false, 'MANUAL'),
    (v_budget_id, 'COMMODITY_INSPECTION', '商检费', 'EXPORT_CLEARANCE', 800, 'ESTIMATED', false, 'MANUAL'),
    (v_budget_id, 'FUMIGATION', '熏蒸费', 'EXPORT_CLEARANCE', 600, 'ESTIMATED', false, 'MANUAL'),
    
    -- 港口费用
    (v_budget_id, 'THC', 'THC码头操作费', 'PORT', 2500, 'ESTIMATED', false, 'MANUAL'),
    (v_budget_id, 'DOC_FEE', '文件费', 'PORT', 300, 'ESTIMATED', false, 'MANUAL'),
    (v_budget_id, 'VGM_FEE', 'VGM称重费', 'PORT', 200, 'ESTIMATED', false, 'MANUAL');

  RAISE NOTICE '费用明细项创建成功，共13项';

END $$;
