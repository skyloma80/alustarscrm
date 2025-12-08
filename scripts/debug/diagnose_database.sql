-- =====================================================
-- 数据库诊断脚本
-- =====================================================

-- 1. 检查 purchase_order_payments 表是否存在
SELECT 
  table_name,
  table_schema
FROM information_schema.tables 
WHERE table_name = 'purchase_order_payments';

-- 2. 检查表结构
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'purchase_order_payments'
ORDER BY ordinal_position;

-- 3. 检查 purchase_orders 的新字段
SELECT 
  column_name,
  data_type,
  column_default
FROM information_schema.columns 
WHERE table_name = 'purchase_orders' 
  AND column_name IN ('paid_amount', 'payment_terms', 'payment_due_date');

-- 4. 检查 RLS 策略
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd
FROM pg_policies 
WHERE tablename = 'purchase_order_payments';

-- 5. 检查触发器
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table
FROM information_schema.triggers 
WHERE event_object_table IN ('purchase_order_payments', 'purchase_orders')
ORDER BY event_object_table, trigger_name;

-- 6. 尝试简单查询测试
SELECT COUNT(*) as total_pos FROM purchase_orders;
SELECT COUNT(*) as total_payments FROM purchase_order_payments;

-- 7. 检查最近的错误（如果有日志表）
SELECT version, name, inserted_at 
FROM supabase_migrations.schema_migrations 
WHERE version >= 55
ORDER BY version DESC;
