-- 检查 file_access_logs 表

-- 1. 检查表是否存在
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
    AND table_name = 'file_access_logs'
) as table_exists;

-- 2. 如果存在，查看表结构
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'file_access_logs'
  AND table_schema = 'public';

-- 3. 查看表的约束
SELECT
  conname as constraint_name,
  contype as constraint_type,
  pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'file_access_logs'::regclass;

-- 4. 查看最近的访问日志
SELECT *
FROM file_access_logs
ORDER BY accessed_at DESC
LIMIT 10;
