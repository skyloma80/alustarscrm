-- ==================== RFQ 报价比较功能测试数据 ====================
-- 此文件包含示例数据，用于测试RFQ报价比较功能
-- 
-- 使用方法：
-- 1. 确保已创建基础数据（客户、供应商、项目）
-- 2. 在Supabase Dashboard的SQL Editor中运行此文件
-- 3. 访问 /rfqs 页面查看测试RFQ
-- 4. 访问 /rfqs/[id]/comparison 查看报价比较

-- 注意：请根据实际的ID调整此脚本

-- ==================== 示例RFQ ====================
-- 假设已有项目ID和供应商ID，请替换为实际ID

-- 示例1：插入测试RFQ
INSERT INTO public.rfq_records (
  id,
  project_id,
  rfq_number,
  issue_date,
  response_deadline,
  required_by_date,
  sent_by,
  sent_at,
  items,
  currency,
  incoterm,
  special_instructions,
  status
) VALUES (
  'test-rfq-001',
  'your-project-id-here', -- 替换为实际项目ID
  'RFQ-2024-11-001',
  CURRENT_DATE,
  CURRENT_DATE + INTERVAL '7 days',
  CURRENT_DATE + INTERVAL '30 days',
  auth.uid(),
  CURRENT_TIMESTAMP,
  '[
    {
      "product_name": "Aluminum Rod",
      "sku": "ALU-ROD-001",
      "quantity": 5000,
      "unit": "pcs",
      "description": "Premium aluminum rod, 6061-T6"
    },
    {
      "product_name": "Aluminum Plate",
      "sku": "ALU-PLA-002",
      "quantity": 500,
      "unit": "sheets",
      "description": "Aluminum plate 5mm thickness"
    }
  ]'::jsonb,
  'USD',
  'FOB',
  'Please quote your best price. Volume discount expected.',
  'Responded'
) ON CONFLICT (id) DO NOTHING;

-- ==================== 示例供应商记录 ====================

-- 供应商 Alpha - 中等价格，快速交货
INSERT INTO public.rfq_supplier_records (
  id,
  rfq_id,
  supplier_id,
  send_status,
  sent_at,
  reply_status,
  replied_at,
  quotation
) VALUES (
  'test-supplier-record-001',
  'test-rfq-001',
  'your-supplier-alpha-id', -- 替换为实际供应商ID
  'Sent',
  CURRENT_TIMESTAMP - INTERVAL '5 days',
  'Replied',
  CURRENT_TIMESTAMP - INTERVAL '3 days',
  '{
    "total_price": 15250.00,
    "currency": "USD",
    "lead_time_days": 15,
    "payment_terms": "Net 30",
    "shipping_terms": "FOB Shanghai",
    "incoterm": "FOB",
    "port_of_loading": "Shanghai",
    "validity_days": 30,
    "items": [
      {
        "product_name": "Aluminum Rod",
        "sku": "ALU-ROD-001",
        "quantity": 5000,
        "unit": "pcs",
        "unit_price": 2.50,
        "total_price": 12500.00,
        "lead_time_days": 15,
        "notes": "Premium grade, certified quality"
      },
      {
        "product_name": "Aluminum Plate",
        "sku": "ALU-PLA-002",
        "quantity": 500,
        "unit": "sheets",
        "unit_price": 5.50,
        "total_price": 2750.00,
        "lead_time_days": 15,
        "notes": "5mm thickness, mill finish"
      }
    ],
    "notes": "Price includes standard packaging. Free shipping for orders over $15,000.",
    "contact_person": "John Smith",
    "contact_email": "john@supplieralpha.com",
    "contact_phone": "+86-21-1234-5678"
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;

-- 供应商 Bravo - 最低价格，较慢交货（优选）
INSERT INTO public.rfq_supplier_records (
  id,
  rfq_id,
  supplier_id,
  send_status,
  sent_at,
  reply_status,
  replied_at,
  quotation
) VALUES (
  'test-supplier-record-002',
  'test-rfq-001',
  'your-supplier-bravo-id', -- 替换为实际供应商ID
  'Sent',
  CURRENT_TIMESTAMP - INTERVAL '5 days',
  'Replied',
  CURRENT_TIMESTAMP - INTERVAL '2 days',
  '{
    "total_price": 14900.00,
    "currency": "USD",
    "lead_time_days": 20,
    "payment_terms": "Net 45",
    "shipping_terms": "CIF Los Angeles",
    "incoterm": "CIF",
    "port_of_loading": "Shanghai",
    "port_of_destination": "Los Angeles",
    "validity_days": 45,
    "items": [
      {
        "product_name": "Aluminum Rod",
        "sku": "ALU-ROD-001",
        "quantity": 5000,
        "unit": "pcs",
        "unit_price": 2.45,
        "total_price": 12250.00,
        "lead_time_days": 20,
        "notes": "Bulk discount applied, excellent quality"
      },
      {
        "product_name": "Aluminum Plate",
        "sku": "ALU-PLA-002",
        "quantity": 500,
        "unit": "sheets",
        "unit_price": 5.30,
        "total_price": 2650.00,
        "lead_time_days": 20,
        "notes": "Premium quality, with certification"
      }
    ],
    "additional_costs": [
      {
        "type": "Insurance",
        "amount": 150.00,
        "description": "Full coverage marine insurance"
      }
    ],
    "notes": "Best price guaranteed. CIF includes all shipping and insurance costs. Extended payment terms available.",
    "contact_person": "Maria Garcia",
    "contact_email": "maria@supplierbravo.com",
    "contact_phone": "+86-755-8765-4321"
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;

-- 供应商 Charlie - 高价格，最快交货
INSERT INTO public.rfq_supplier_records (
  id,
  rfq_id,
  supplier_id,
  send_status,
  sent_at,
  reply_status,
  replied_at,
  quotation
) VALUES (
  'test-supplier-record-003',
  'test-rfq-001',
  'your-supplier-charlie-id', -- 替换为实际供应商ID
  'Sent',
  CURRENT_TIMESTAMP - INTERVAL '5 days',
  'Replied',
  CURRENT_TIMESTAMP - INTERVAL '4 days',
  '{
    "total_price": 15500.00,
    "currency": "USD",
    "lead_time_days": 12,
    "payment_terms": "Net 30",
    "shipping_terms": "FOB Shanghai",
    "incoterm": "FOB",
    "port_of_loading": "Shanghai",
    "validity_days": 30,
    "items": [
      {
        "product_name": "Aluminum Rod",
        "sku": "ALU-ROD-001",
        "quantity": 5000,
        "unit": "pcs",
        "unit_price": 2.55,
        "total_price": 12750.00,
        "lead_time_days": 12,
        "notes": "Express production, highest grade material"
      },
      {
        "product_name": "Aluminum Plate",
        "sku": "ALU-PLA-002",
        "quantity": 500,
        "unit": "sheets",
        "unit_price": 5.50,
        "total_price": 2750.00,
        "lead_time_days": 12,
        "notes": "Premium finish, expedited delivery"
      }
    ],
    "notes": "Fastest delivery available. Rush order surcharge included. Premium quality guaranteed.",
    "contact_person": "David Chen",
    "contact_email": "david@suppliercharlie.com",
    "contact_phone": "+86-20-9876-5432"
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;

-- 供应商 Delta - 无报价（用于测试导入功能）
INSERT INTO public.rfq_supplier_records (
  id,
  rfq_id,
  supplier_id,
  send_status,
  sent_at,
  reply_status,
  quotation
) VALUES (
  'test-supplier-record-004',
  'test-rfq-001',
  'your-supplier-delta-id', -- 替换为实际供应商ID
  'Sent',
  CURRENT_TIMESTAMP - INTERVAL '5 days',
  'NoReply',
  NULL
) ON CONFLICT (id) DO NOTHING;

-- ==================== 验证查询 ====================

-- 查看测试RFQ
-- SELECT * FROM public.rfq_records WHERE id = 'test-rfq-001';

-- 查看所有供应商报价
-- SELECT 
--   rsr.id,
--   s.name as supplier_name,
--   rsr.reply_status,
--   rsr.quotation->>'total_price' as total_price,
--   rsr.quotation->>'lead_time_days' as lead_time
-- FROM public.rfq_supplier_records rsr
-- JOIN public.suppliers s ON s.id = rsr.supplier_id
-- WHERE rsr.rfq_id = 'test-rfq-001';

-- 使用数据库函数获取统计
-- SELECT * FROM get_rfq_quotation_stats('test-rfq-001');
-- SELECT * FROM get_lowest_quotation('test-rfq-001');

-- ==================== 清理测试数据 ====================
-- 如需清理测试数据，运行以下命令：

-- DELETE FROM public.rfq_supplier_records WHERE rfq_id = 'test-rfq-001';
-- DELETE FROM public.rfq_records WHERE id = 'test-rfq-001';

-- ==================== 注意事项 ====================
-- 1. 运行前请先替换所有 'your-xxx-id' 为实际的ID
-- 2. 确保对应的项目和供应商已存在
-- 3. 可以根据需要调整报价数据
-- 4. 测试完成后记得清理测试数据
