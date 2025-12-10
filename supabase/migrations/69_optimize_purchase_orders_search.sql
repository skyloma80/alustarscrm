-- =====================================================
-- 采购订单列表页查询性能优化
-- =====================================================
-- 问题：GET /purchase-orders 耗时 8092ms
-- 原因：缺少索引，特别是模糊搜索和关联查询
-- 目标：< 500ms

-- 1. 模糊搜索索引（使用 pg_trgm）
-- =====================================================
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- PO 编号模糊搜索索引
CREATE INDEX IF NOT EXISTS idx_purchase_orders_po_number_trgm 
ON purchase_orders USING gin (po_number gin_trgm_ops);

-- 供应商名称模糊搜索索引
CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier_name_trgm 
ON purchase_orders USING gin (supplier_name gin_trgm_ops);

-- 2. 状态筛选索引
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status 
ON purchase_orders (status);

-- 3. 外键关联索引（用于 JOIN）
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_purchase_orders_project_id 
ON purchase_orders (project_id);

CREATE INDEX IF NOT EXISTS idx_purchase_orders_rfq_id 
ON purchase_orders (rfq_id);

CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier_id 
ON purchase_orders (supplier_id);

-- 4. 排序索引（默认按创建时间降序）
-- =====================================================
-- 状态 + 创建时间组合索引
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status_created 
ON purchase_orders (status, created_at DESC);

-- 状态 + 订单日期组合索引
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status_order_date 
ON purchase_orders (status, order_date DESC);

-- 5. 筛选器组合索引
-- =====================================================
-- 供应商 + 状态 + 创建时间
CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier_status_created 
ON purchase_orders (supplier_id, status, created_at DESC);

-- 项目 + 状态 + 创建时间
CREATE INDEX IF NOT EXISTS idx_purchase_orders_project_status_created 
ON purchase_orders (project_id, status, created_at DESC);

-- 6. 分析表统计信息
-- =====================================================
ANALYZE purchase_orders;

-- 验证索引创建
-- =====================================================
-- 运行以下查询检查索引：
-- SELECT 
--   schemaname,
--   tablename,
--   indexname,
--   indexdef
-- FROM pg_indexes 
-- WHERE tablename = 'purchase_orders'
-- ORDER BY indexname;
