-- 检查 projects 表的索引状态
-- 用于诊断性能问题

-- 1. 检查 pg_trgm 扩展是否已安装
SELECT * FROM pg_extension WHERE extname = 'pg_trgm';

-- 2. 检查三元组索引是否存在
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'projects'
    AND indexname LIKE '%trgm%';

-- 3. 检查所有 projects 相关索引
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'projects'
ORDER BY indexname;

-- 4. 检查表统计信息
SELECT 
    schemaname,
    tablename,
    n_live_tup as row_count,
    last_vacuum,
    last_analyze
FROM pg_stat_user_tables
WHERE tablename = 'projects';

-- 5. 分析查询计划（示例）
EXPLAIN ANALYZE
SELECT 
    id, project_number, name, customer_name, status, stage, 
    probability, expected_close_date, notes, created_at
FROM projects
WHERE 
    name ILIKE '%test%' 
    OR customer_name ILIKE '%test%' 
    OR project_number ILIKE '%test%'
ORDER BY created_at DESC
LIMIT 24;
