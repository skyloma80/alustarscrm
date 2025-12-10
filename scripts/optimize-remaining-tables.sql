-- ============================================
-- 性能优化：为剩余表添加索引
-- 执行：在 Supabase Studio SQL Editor 中运行
-- 预计提升：90%+ 查询速度
-- ============================================

-- 1. 启用 pg_trgm 扩展（如果未启用）
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================
-- RFQs 表优化
-- ============================================

-- 模糊搜索索引（ILIKE 查询）
CREATE INDEX IF NOT EXISTS idx_rfqs_rfq_number_trgm 
ON rfqs USING gin (rfq_number gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_rfqs_customer_name_trgm 
ON rfqs USING gin (customer_name gin_trgm_ops);

-- 状态 + 排序索引
CREATE INDEX IF NOT EXISTS idx_rfqs_status_created 
ON rfqs (status, created_at DESC);

-- 外键索引
CREATE INDEX IF NOT EXISTS idx_rfqs_customer_id 
ON rfqs (customer_id);

CREATE INDEX IF NOT EXISTS idx_rfqs_project_id 
ON rfqs (project_id);

-- ============================================
-- Quotations 表优化
-- ============================================

-- 模糊搜索索引
CREATE INDEX IF NOT EXISTS idx_quotations_quotation_number_trgm 
ON quotations USING gin (quotation_number gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_quotations_customer_name_trgm 
ON quotations USING gin (customer_name gin_trgm_ops);

-- 状态 + 排序索引
CREATE INDEX IF NOT EXISTS idx_quotations_status_created 
ON quotations (status, created_at DESC);

-- 外键索引
CREATE INDEX IF NOT EXISTS idx_quotations_customer_id 
ON quotations (customer_id);

CREATE INDEX IF NOT EXISTS idx_quotations_project_id 
ON quotations (project_id);

-- ============================================
-- Orders 表优化
-- ============================================

-- 模糊搜索索引
CREATE INDEX IF NOT EXISTS idx_orders_order_number_trgm 
ON orders USING gin (order_number gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_orders_customer_name_trgm 
ON orders USING gin (customer_name gin_trgm_ops);

-- 状态 + 排序索引
CREATE INDEX IF NOT EXISTS idx_orders_status_created 
ON orders (status, created_at DESC);

-- 外键索引
CREATE INDEX IF NOT EXISTS idx_orders_customer_id 
ON orders (customer_id);

CREATE INDEX IF NOT EXISTS idx_orders_project_id 
ON orders (project_id);

CREATE INDEX IF NOT EXISTS idx_orders_quotation_id 
ON orders (quotation_id);

-- ============================================
-- Customers 表优化
-- ============================================

-- 模糊搜索索引
CREATE INDEX IF NOT EXISTS idx_customers_customer_number_trgm 
ON customers USING gin (customer_number gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_customers_name_trgm 
ON customers USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_customers_short_name_trgm 
ON customers USING gin (short_name gin_trgm_ops);

-- 状态索引
CREATE INDEX IF NOT EXISTS idx_customers_status 
ON customers (status);

-- ============================================
-- Suppliers 表优化
-- ============================================

-- 模糊搜索索引
CREATE INDEX IF NOT EXISTS idx_suppliers_supplier_number_trgm 
ON suppliers USING gin (supplier_number gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_suppliers_name_trgm 
ON suppliers USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_suppliers_short_name_trgm 
ON suppliers USING gin (short_name gin_trgm_ops);

-- 状态索引
CREATE INDEX IF NOT EXISTS idx_suppliers_status 
ON suppliers (status);

-- ============================================
-- Products 表优化
-- ============================================

-- 模糊搜索索引
CREATE INDEX IF NOT EXISTS idx_products_sku_trgm 
ON products USING gin (sku gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_products_name_trgm 
ON products USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_products_part_number_trgm 
ON products USING gin (part_number gin_trgm_ops);

-- 外键索引
CREATE INDEX IF NOT EXISTS idx_products_project_id 
ON products (project_id);

-- ============================================
-- Files 表优化
-- ============================================

-- 模糊搜索索引
CREATE INDEX IF NOT EXISTS idx_files_name_trgm 
ON files USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_files_path_trgm 
ON files USING gin (path gin_trgm_ops);

-- 外键和筛选索引
CREATE INDEX IF NOT EXISTS idx_files_scope_ref 
ON files (scope, ref_id);

CREATE INDEX IF NOT EXISTS idx_files_document_type 
ON files (document_type);

CREATE INDEX IF NOT EXISTS idx_files_uploaded_by 
ON files (uploaded_by);

-- 创建时间索引
CREATE INDEX IF NOT EXISTS idx_files_created_at 
ON files (created_at DESC);

-- ============================================
-- RFQ Items 表优化
-- ============================================

CREATE INDEX IF NOT EXISTS idx_rfq_items_rfq_id 
ON rfq_items (rfq_id);

CREATE INDEX IF NOT EXISTS idx_rfq_items_product_id 
ON rfq_items (product_id);

CREATE INDEX IF NOT EXISTS idx_rfq_items_sku 
ON rfq_items (sku);

-- ============================================
-- Quotation Items 表优化
-- ============================================

CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id 
ON quotation_items (quotation_id);

CREATE INDEX IF NOT EXISTS idx_quotation_items_product_id 
ON quotation_items (product_id);

CREATE INDEX IF NOT EXISTS idx_quotation_items_sku 
ON quotation_items (sku);

-- ============================================
-- Order Items 表优化
-- ============================================

CREATE INDEX IF NOT EXISTS idx_order_items_order_id 
ON order_items (order_id);

CREATE INDEX IF NOT EXISTS idx_order_items_product_id 
ON order_items (product_id);

CREATE INDEX IF NOT EXISTS idx_order_items_sku 
ON order_items (sku);

-- ============================================
-- Purchase Order Items 表优化
-- ============================================

CREATE INDEX IF NOT EXISTS idx_purchase_order_items_purchase_order_id 
ON purchase_order_items (purchase_order_id);

CREATE INDEX IF NOT EXISTS idx_purchase_order_items_product_id 
ON purchase_order_items (product_id);

CREATE INDEX IF NOT EXISTS idx_purchase_order_items_sku 
ON purchase_order_items (sku);

-- ============================================
-- Product Cost History 表优化
-- ============================================

-- SKU 索引（最重要）
CREATE INDEX IF NOT EXISTS idx_product_cost_history_sku 
ON product_cost_history (product_sku);

CREATE INDEX IF NOT EXISTS idx_product_cost_history_sku_active 
ON product_cost_history (product_sku, is_active);

-- 外键索引
CREATE INDEX IF NOT EXISTS idx_product_cost_history_supplier_id 
ON product_cost_history (supplier_id);

CREATE INDEX IF NOT EXISTS idx_product_cost_history_purchase_order_id 
ON product_cost_history (purchase_order_id);

-- 日期索引
CREATE INDEX IF NOT EXISTS idx_product_cost_history_order_date 
ON product_cost_history (order_date DESC);

-- ============================================
-- 验证索引创建
-- ============================================

-- 查询所有新创建的索引
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;

-- 查询索引大小
SELECT
  schemaname,
  tablename,
  indexname,
  pg_size_pretty(pg_relation_size(schemaname||'.'||indexname)) as index_size
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname LIKE 'idx_%'
ORDER BY pg_relation_size(schemaname||'.'||indexname) DESC
LIMIT 20;

-- ============================================
-- 完成提示
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '✅ 索引优化完成！';
  RAISE NOTICE '📊 已为以下表添加索引：';
  RAISE NOTICE '   - RFQs';
  RAISE NOTICE '   - Quotations';
  RAISE NOTICE '   - Orders';
  RAISE NOTICE '   - Customers';
  RAISE NOTICE '   - Suppliers';
  RAISE NOTICE '   - Products';
  RAISE NOTICE '   - Files';
  RAISE NOTICE '   - 所有 Items 表';
  RAISE NOTICE '   - Product Cost History';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 预计性能提升：90%+';
  RAISE NOTICE '⚡ 模糊搜索加速：10-100倍';
  RAISE NOTICE '';
  RAISE NOTICE '📝 下一步：测试列表页加载速度';
END $$;
