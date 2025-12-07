-- =====================================================
-- 测试订单数据 - 用于测试PI生成
-- 创建时间: 2025-12-07
-- 说明: 创建一个完整的测试订单及相关数据
-- =====================================================

-- 1. 确保有测试客户
INSERT INTO customers (
  id,
  customer_number,
  name,
  short_name,
  email,
  phone,
  address,
  city,
  country,
  currency,
  created_at
) VALUES (
  'test-customer-001',
  'CUST-2025-00001',
  'ACME Corporation USA',
  'ACME',
  'orders@acme-corp.com',
  '+1-555-0123',
  '123 Tech Street, Silicon Valley',
  'San Francisco',
  'United States',
  'USD',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  updated_at = NOW();

-- 2. 创建测试项目
INSERT INTO projects (
  id,
  project_number,
  name,
  customer_id,
  customer_name,
  owner_id,
  status,
  created_by,
  created_at
) VALUES (
  'test-project-001',
  'PROJ-2025-00001',
  'Smart Home Equipment Project 2025',
  'test-customer-001',
  'ACME Corporation USA',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'active',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  updated_at = NOW();

-- 3. 确保有测试产品
INSERT INTO products (
  id,
  sku,
  name,
  name_cn,
  part_number,
  unit,
  price_with_tax,
  currency,
  description,
  specs,
  created_at
) VALUES 
(
  'test-product-001',
  'PRD-2025-00001',
  'High-Quality PCB Board',
  '高品质PCB板',
  'PCB-HQ-001',
  'pcs',
  12.50,
  'USD',
  'Premium quality printed circuit board with gold plating',
  '{"size": "100x150mm", "layers": 4, "material": "FR-4", "thickness": "1.6mm"}',
  NOW()
),
(
  'test-product-002',
  'PRD-2025-00002',
  'Premium Cotton Fabric',
  '优质棉布',
  'FAB-COT-001',
  'meter',
  8.00,
  'USD',
  '100% organic cotton fabric for high-end garments',
  '{"width": "150cm", "weight": "200g/m2", "composition": "100% cotton"}',
  NOW()
),
(
  'test-product-003',
  'PRD-2025-00003',
  'Industrial Machinery Parts Set',
  '工业机械配件套装',
  'MACH-SET-001',
  'set',
  350.00,
  'USD',
  'Complete set of industrial machinery replacement parts',
  '{"pieces": 12, "material": "Stainless Steel", "weight": "5kg/set"}',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price_with_tax = EXCLUDED.price_with_tax,
  updated_at = NOW();

-- 4. 创建测试订单  
INSERT INTO orders (
  id,
  order_number,
  customer_id,
  customer_name,
  project_id,
  order_date,
  expected_delivery_date,
  status,
  currency,
  exchange_rate,
  total_amount,
  paid_amount,
  incoterm,
  port_of_loading,
  port_of_destination,
  payment_term,
  notes,
  created_by,
  created_at
) VALUES (
  'test-order-001',
  'ORD-2025-00001',
  'test-customer-001',
  'ACME Corporation USA',
  'test-project-001',
  CURRENT_DATE,
  CURRENT_DATE + INTERVAL '45 days',
  'confirmed',
  'USD',
  1.0,
  4375.00,
  0.00,
  'FOB',
  'Chongqing, China',
  'Los Angeles, USA',
  'T/T 30% deposit, 70% before shipment',
  'Test order for PI generation - Please handle with care',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  total_amount = EXCLUDED.total_amount,
  updated_at = NOW();

-- 5. 创建订单明细
INSERT INTO order_items (
  id,
  order_id,
  product_id,
  product_name,
  product_name_cn,
  sku,
  part_number,
  description,
  quantity,
  unit,
  unit_price,
  currency,
  subtotal,
  sort_order,
  created_at
) VALUES 
(
  'test-order-item-001',
  'test-order-001',
  'test-product-001',
  'High-Quality PCB Board',
  '高品质PCB板',
  'PRD-2025-00001',
  'PCB-HQ-001',
  'Premium quality printed circuit board with gold plating - 100x150mm, 4 layers',
  200,
  'pcs',
  12.50,
  'USD',
  2500.00,
  1,
  NOW()
),
(
  'test-order-item-002',
  'test-order-001',
  'test-product-002',
  'Premium Cotton Fabric',
  '优质棉布',
  'PRD-2025-00002',
  'FAB-COT-001',
  '100% organic cotton fabric for high-end garments - 150cm width',
  150,
  'meter',
  8.00,
  'USD',
  1200.00,
  2,
  NOW()
),
(
  'test-order-item-003',
  'test-order-001',
  'test-product-003',
  'Industrial Machinery Parts Set',
  '工业机械配件套装',
  'PRD-2025-00003',
  'MACH-SET-001',
  'Complete set of industrial machinery replacement parts - 12 pieces',
  2,
  'set',
  350.00,
  'USD',
  700.00,
  3,
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  quantity = EXCLUDED.quantity,
  unit_price = EXCLUDED.unit_price,
  subtotal = EXCLUDED.subtotal,
  updated_at = NOW();

-- 6. 添加成本分配数据（可选，用于显示贸易条款费用）
INSERT INTO order_cost_allocations (
  id,
  order_id,
  order_item_id,
  product_id,
  product_name,
  sku,
  quantity,
  product_cost,
  domestic_transport_allocated,
  customs_clearance_allocated,
  port_charges_allocated,
  inspection_allocated,
  international_freight_allocated,
  insurance_allocated,
  import_duty_allocated,
  destination_clearance_allocated,
  destination_transport_allocated,
  total_cost_per_unit,
  selling_price_per_unit,
  profit_margin,
  created_at
) VALUES 
(
  'test-cost-001',
  'test-order-001',
  'test-order-item-001',
  'test-product-001',
  'High-Quality PCB Board',
  'PRD-2025-00001',
  200,
  8.00,
  0.30,
  0.20,
  0.15,
  0.10,
  0.80,
  0.10,
  0.50,
  0.30,
  0.40,
  10.85,
  12.50,
  0.15,
  NOW()
),
(
  'test-cost-002',
  'test-order-001',
  'test-order-item-002',
  'test-product-002',
  'Premium Cotton Fabric',
  'PRD-2025-00002',
  150,
  5.50,
  0.20,
  0.15,
  0.10,
  0.08,
  0.50,
  0.08,
  0.30,
  0.20,
  0.30,
  7.41,
  8.00,
  0.08,
  NOW()
),
(
  'test-cost-003',
  'test-order-001',
  'test-order-item-003',
  'test-product-003',
  'Industrial Machinery Parts Set',
  'PRD-2025-00003',
  2,
  280.00,
  5.00,
  3.00,
  2.50,
  2.00,
  15.00,
  2.00,
  8.00,
  5.00,
  7.50,
  330.00,
  350.00,
  0.06,
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  product_cost = EXCLUDED.product_cost,
  updated_at = NOW();

-- 完成提示
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ 测试订单数据创建完成！';
  RAISE NOTICE '========================================';
  RAISE NOTICE '订单号: ORD-2025-00001';
  RAISE NOTICE '客户: ACME Corporation USA';
  RAISE NOTICE '项目: Smart Home Equipment Project 2025';
  RAISE NOTICE '订单金额: $4,375.00 USD';
  RAISE NOTICE '产品数量: 3 种产品';
  RAISE NOTICE '订单状态: 已确认 (confirmed)';
  RAISE NOTICE '========================================';
  RAISE NOTICE '💡 现在可以访问订单详情页测试生成PI功能了！';
  RAISE NOTICE '========================================';
END $$;
