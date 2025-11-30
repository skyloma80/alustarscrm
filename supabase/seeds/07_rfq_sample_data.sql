-- =====================================================
-- RFQ 示例数据
-- =====================================================
-- 创建完整的 RFQ 测试数据，包含产品明细、供应商关联等

-- 获取必要的 ID
DO $$
DECLARE
  v_user_id uuid;
  v_project_id text;
  v_customer_id text;
  v_supplier1_id text;
  v_supplier2_id text;
  v_supplier3_id text;
  v_rfq_id text;
BEGIN
  -- 获取用户 ID
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'admin@alustars.com' LIMIT 1;
  
  -- 获取项目 ID (如果不存在就跳过)
  SELECT id INTO v_project_id FROM public.projects LIMIT 1;
  
  -- 获取客户 ID (如果不存在就跳过)
  SELECT id INTO v_customer_id FROM public.customers LIMIT 1;
  
  -- 获取供应商 ID
  SELECT id INTO v_supplier1_id FROM public.suppliers WHERE supplier_number = 'SUP-001' LIMIT 1;
  SELECT id INTO v_supplier2_id FROM public.suppliers WHERE supplier_number = 'SUP-002' LIMIT 1;
  SELECT id INTO v_supplier3_id FROM public.suppliers WHERE supplier_number = 'SUP-003' LIMIT 1;

  -- 生成 RFQ ID
  v_rfq_id := gen_random_uuid()::text;

  -- 1. 创建 RFQ 主记录
  INSERT INTO public.rfqs (
    id,
    rfq_number,
    title,
    description,
    project_id,
    customer_id,
    currency,
    incoterm,
    payment_terms,
    status,
    issue_date,
    response_deadline,
    required_by_date,
    port_of_loading,
    port_of_destination,
    special_instructions,
    created_by,
    created_at
  ) VALUES (
    v_rfq_id,
    'RFQ-2024-99999',  -- 使用旧年份避免与新创建的 RFQ 冲突
    '电子产品配件采购询价',
    '需要采购一批电子产品配件，用于出口项目',
    v_project_id,
    v_customer_id,
    'CNY',
    'FOB Shanghai',
    '30% T/T in advance, 70% before shipment',
    'draft',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '7 days',
    CURRENT_DATE + INTERVAL '30 days',
    'Shanghai Port',
    'Los Angeles Port',
    '请提供详细的产品规格书和质检报告',
    v_user_id,
    NOW()
  );

  -- 2. 创建 RFQ 产品明细（完整的产品信息）
  INSERT INTO public.rfq_items (
    id,
    rfq_id,
    product_name,
    product_name_cn,
    description,
    sku,
    part_number,
    quantity,
    unit,
    target_price,
    currency,
    sort_order,
    remarks
  ) VALUES 
  (
    gen_random_uuid()::text,
    v_rfq_id,
    'Aluminum Profile',
    '铝型材',
    '6063-T5 工业铝型材，表面阳极氧化处理',
    'ALU-6063-T5-001',
    'AP-2040-500',
    1000,
    'PCS',
    5.50,
    'CNY',
    1,
    '长度 500mm，需要提供材质证明'
  ),
  (
    gen_random_uuid()::text,
    v_rfq_id,
    'LED Driver',
    'LED驱动电源',
    '12V 5A LED驱动电源，恒压输出',
    'LED-DRV-12V5A',
    'LD-12V5A-001',
    500,
    'PCS',
    3.80,
    'CNY',
    2,
    '需要 CE、RoHS 认证'
  ),
  (
    gen_random_uuid()::text,
    v_rfq_id,
    'Plastic Housing',
    '塑料外壳',
    'ABS材质外壳，注塑成型',
    'HOUS-ABS-001',
    'PH-ABS-120',
    2000,
    'PCS',
    1.20,
    'CNY',
    3,
    '颜色：黑色，表面磨砂处理'
  ),
  (
    gen_random_uuid()::text,
    v_rfq_id,
    'Screw Set',
    '螺丝套装',
    'M3*8 304不锈钢螺丝',
    'SCR-M3-8-SS304',
    'SS-M3*8-100',
    10000,
    'PCS',
    0.05,
    'CNY',
    4,
    '包装：100pcs/bag'
  );

  -- 3. 关联供应商
  IF v_supplier1_id IS NOT NULL THEN
    INSERT INTO public.rfq_suppliers (
      id,
      rfq_id,
      supplier_id,
      send_status,
      created_at
    ) VALUES 
    (gen_random_uuid()::text, v_rfq_id, v_supplier1_id, 'pending', NOW());
  END IF;

  IF v_supplier2_id IS NOT NULL THEN
    INSERT INTO public.rfq_suppliers (
      id,
      rfq_id,
      supplier_id,
      send_status,
      created_at
    ) VALUES 
    (gen_random_uuid()::text, v_rfq_id, v_supplier2_id, 'pending', NOW());
  END IF;

  IF v_supplier3_id IS NOT NULL THEN
    INSERT INTO public.rfq_suppliers (
      id,
      rfq_id,
      supplier_id,
      send_status,
      created_at
    ) VALUES 
    (gen_random_uuid()::text, v_rfq_id, v_supplier3_id, 'pending', NOW());
  END IF;

  RAISE NOTICE '✅ RFQ 示例数据创建成功';
  RAISE NOTICE '   RFQ编号: RFQ-2025-00001';
  RAISE NOTICE '   产品数量: 4 个';
  RAISE NOTICE '   关联供应商: % 个', (SELECT COUNT(*) FROM public.rfq_suppliers WHERE rfq_id = v_rfq_id);
  RAISE NOTICE '';
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '❌ RFQ 数据创建失败: %', SQLERRM;
END $$;
