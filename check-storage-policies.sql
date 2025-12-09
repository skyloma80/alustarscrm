-- 检查 Storage 权限策略

-- 1. 查看 storage.buckets 配置
SELECT 
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE name = 'documents';

-- 2. 查看 storage.objects 的 RLS 策略
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE schemaname = 'storage' 
  AND tablename = 'objects';

-- 3. 检查 RLS 是否启用
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'storage' 
  AND tablename = 'objects';

-- 4. 查看特定文件信息
SELECT 
  id,
  name,
  bucket_id,
  owner,
  created_at,
  metadata
FROM storage.objects
WHERE id = '2b2d65e5-284f-4009-adc4-5666d078ba2f'
   OR name LIKE '%2b2d65e5%';
