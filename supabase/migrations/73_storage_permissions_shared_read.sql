-- =====================================================
-- Storage 权限策略：公开读，创建者可写
-- =====================================================
-- 需求：
-- 1. 所有登录用户可以查看所有文件
-- 2. 所有登录用户可以上传新文件
-- 3. 只有文件创建者可以删除/覆盖自己的文件
-- 4. 覆盖上传（upsert）需要删除权限，所以只有创建者能覆盖
-- =====================================================

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Allow authenticated users to read all files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload files" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update their own files" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete their own files" ON storage.objects;

-- =====================================================
-- 1. 读取权限：所有登录用户可以查看
-- =====================================================
CREATE POLICY "Allow authenticated users to read all files"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'documents');

-- =====================================================
-- 2. 上传权限：所有登录用户可以上传新文件
-- =====================================================
CREATE POLICY "Allow authenticated users to upload files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents'
  AND auth.uid() IS NOT NULL  -- 必须登录
);

-- =====================================================
-- 3. 更新权限：只有创建者可以更新自己的文件
-- =====================================================
-- 注意：更新元数据，不是覆盖文件内容
CREATE POLICY "Allow users to update their own files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'documents'
  AND auth.uid() = owner  -- 只能更新自己的文件
)
WITH CHECK (
  bucket_id = 'documents'
  AND auth.uid() = owner
);

-- =====================================================
-- 4. 删除权限：只有创建者可以删除自己的文件
-- =====================================================
-- 注意：覆盖上传（upsert: true）需要此权限
CREATE POLICY "Allow users to delete their own files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents'
  AND auth.uid() = owner  -- 只能删除自己的文件
);

-- =====================================================
-- 验证策略
-- =====================================================
-- 查看所有策略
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
WHERE tablename = 'objects'
  AND schemaname = 'storage'
ORDER BY policyname;

-- =====================================================
-- 说明文档
-- =====================================================
-- 注意：由于权限限制，无法给 storage.objects 的策略添加注释
-- 策略说明：
-- 1. "Allow authenticated users to read all files": 所有登录用户可以查看所有文件（公开读）
-- 2. "Allow authenticated users to upload files": 所有登录用户可以上传新文件到任意路径
-- 3. "Allow users to update their own files": 只有文件创建者可以更新自己文件的元数据
-- 4. "Allow users to delete their own files": 只有文件创建者可以删除自己的文件（覆盖上传需要此权限）
