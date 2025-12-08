-- 验证 Migration 50 是否成功
-- 在 Supabase Studio SQL Editor 中运行此脚本

-- 1. 检查表是否创建
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
  AND table_name IN (
    'order_payments',
    'shipments', 
    'customs_clearance',
    'invoices',
    'order_document_requirements'
  )
ORDER BY table_name;

-- 预期结果：返回 5 个表

-- 2. 检查 orders 表新增的字段
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'orders'
  AND column_name = 'business_model';

-- 预期结果：business_model TEXT DEFAULT 'trading'

-- 3. 检查文档配置数据
SELECT 
  order_status, 
  COUNT(*) as doc_count,
  SUM(CASE WHEN is_required THEN 1 ELSE 0 END) as required_count,
  SUM(CASE WHEN NOT is_required THEN 1 ELSE 0 END) as optional_count
FROM order_document_requirements
GROUP BY order_status
ORDER BY 
  CASE order_status
    WHEN 'confirmed' THEN 1
    WHEN 'procurement' THEN 2
    WHEN 'ready_to_ship' THEN 3
    WHEN 'shipped' THEN 4
    WHEN 'delivered' THEN 5
    WHEN 'completed' THEN 6
  END;

-- 预期结果：
-- confirmed: 5 (3必需, 2可选)
-- procurement: 3 (1必需, 2可选)
-- ready_to_ship: 3 (1必需, 2可选)
-- shipped: 8 (4必需, 4可选)
-- delivered: 4 (1必需, 3可选)
-- completed: 1 (1必需, 0可选)

-- 4. 检查索引
SELECT 
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('order_payments', 'shipments', 'customs_clearance', 'invoices')
ORDER BY tablename, indexname;

-- 5. 检查触发器
SELECT 
  trigger_name,
  event_object_table as table_name,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table IN ('order_payments', 'shipments', 'customs_clearance', 'invoices')
ORDER BY event_object_table, trigger_name;

-- 预期结果：每个表应该有 update_XXX_updated_at 触发器，order_payments 还有 update_order_paid_amount_on_payment

-- 6. 检查 RLS 策略
SELECT 
  tablename,
  policyname,
  permissive,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('order_payments', 'shipments', 'customs_clearance', 'invoices', 'order_document_requirements')
ORDER BY tablename, policyname;

-- 7. 查看必需文档清单
SELECT 
  order_status,
  document_name,
  is_required,
  description
FROM order_document_requirements
WHERE is_required = true
ORDER BY 
  CASE order_status
    WHEN 'confirmed' THEN 1
    WHEN 'procurement' THEN 2
    WHEN 'ready_to_ship' THEN 3
    WHEN 'shipped' THEN 4
    WHEN 'delivered' THEN 5
    WHEN 'completed' THEN 6
  END,
  sort_order;

-- 总共应该有 10 个必需文档
