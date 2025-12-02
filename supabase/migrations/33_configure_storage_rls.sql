-- 配置 Storage RLS 策略
-- 允许认证用户上传、读取、删除和更新文件

-- 删除可能存在的旧策略
DROP POLICY IF EXISTS "documents_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_delete_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_update_policy" ON storage.objects;

-- 创建新的 RLS 策略

-- 1. 允许认证用户上传文件到 documents bucket
CREATE POLICY "documents_insert_policy"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

-- 2. 允许认证用户读取 documents bucket 中的文件
CREATE POLICY "documents_select_policy"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'documents');

-- 3. 允许认证用户删除 documents bucket 中的文件
CREATE POLICY "documents_delete_policy"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'documents');

-- 4. 允许认证用户更新 documents bucket 中的文件
CREATE POLICY "documents_update_policy"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'documents')
WITH CHECK (bucket_id = 'documents');
