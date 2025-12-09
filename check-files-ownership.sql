-- 检查 files 表的所有权相关字段

-- 1. 查看 files 表结构
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'files'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. 查看特定文件的详细信息
SELECT *
FROM files
WHERE id = '2b2d65e5-284f-4009-adc4-5666d078ba2f';

-- 3. 查看 files 表的 RLS 策略
SELECT 
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'files';

-- 4. 检查 RLS 是否启用
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public' 
  AND tablename = 'files';

-- 5. 查看当前用户信息（用于测试）
SELECT 
  current_user as postgres_user,
  current_setting('request.jwt.claims', true)::json->>'sub' as jwt_user_id;
