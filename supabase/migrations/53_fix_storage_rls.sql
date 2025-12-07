-- =====================================================
-- 修复 Storage RLS 配置
-- 创建时间: 2024-12-05
-- 说明: 确保 documents bucket 的 RLS 正确配置
-- =====================================================

-- 1. 确保 documents bucket 存在
-- 注意：公开访问权限通过RLS策略控制，不再使用public列
-- bucket已在之前的迁移中创建

-- 2. 删除所有旧的策略
DROP POLICY IF EXISTS "documents_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_delete_policy" ON storage.objects;
DROP POLICY IF EXISTS "documents_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "Give authenticated users access to documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated reads from documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated deletes from documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users full access to documents" ON storage.objects;

-- 3. 创建新的宽松策略（所有认证用户都可以完全访问）
CREATE POLICY "Allow authenticated users full access to documents"
ON storage.objects
FOR ALL
TO authenticated
USING (bucket_id = 'documents')
WITH CHECK (bucket_id = 'documents');
