-- Storage RLS 策略配置
-- 请在 Supabase SQL Editor 中执行此脚本

-- 1. 删除已存在的策略（如果有）
DROP POLICY IF EXISTS "documents_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_delete_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_update_policy" ON storage.objects;

-- 2. 创建新策略

-- 允许认证用户上传文件
CREATE POLICY "documents_insert_policy"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

-- 允许认证用户读取文件
CREATE POLICY "documents_select_policy"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'documents');

-- 允许认证用户删除文件
CREATE POLICY "documents_delete_policy"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'documents');

-- 允许认证用户更新文件
CREATE POLICY "documents_update_policy"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'documents')
WITH CHECK (bucket_id = 'documents');

-- 验证策略是否创建成功
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'objects'
AND schemaname = 'storage'
ORDER BY policyname;
