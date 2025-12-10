-- =====================================================
-- 检查采购订单表索引
-- =====================================================

-- 1. 查看所有索引
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename = 'purchase_orders'
ORDER BY indexname;

-- 2. 检查 pg_trgm 扩展
SELECT * FROM pg_extension WHERE extname = 'pg_trgm';

-- 3. 分析表大小和索引大小
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) AS indexes_size
FROM pg_tables
WHERE tablename = 'purchase_orders';

-- 4. 测试查询性能（模拟列表页查询）
EXPLAIN ANALYZE
SELECT *
FROM purchase_orders
WHERE status = 'Draft'
ORDER BY created_at DESC
LIMIT 10;

-- 5. 测试模糊搜索性能
EXPLAIN ANALYZE
SELECT *
FROM purchase_orders
WHERE po_number ILIKE '%2025%' OR supplier_name ILIKE '%2025%'
ORDER BY created_at DESC
LIMIT 10;

-- 6. 测试关联查询性能
EXPLAIN ANALYZE
SELECT 
  po.*,
  p.name as project_name,
  r.rfq_number
FROM purchase_orders po
LEFT JOIN projects p ON po.project_id = p.id
LEFT JOIN rfqs r ON po.rfq_id = r.id
ORDER BY po.created_at DESC
LIMIT 10;
