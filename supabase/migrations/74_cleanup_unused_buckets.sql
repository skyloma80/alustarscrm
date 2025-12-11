-- =====================================================
-- 清理不需要的 Storage Buckets
-- =====================================================
-- 只保留 documents bucket，删除 uploads 和 products
-- =====================================================

-- 1. 删除 uploads bucket 的所有策略
DROP POLICY IF EXISTS "Allow authenticated users to upload files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to read uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update their uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete their uploads" ON storage.objects;

-- 2. 删除 products bucket 的所有策略
DROP POLICY IF EXISTS "Allow authenticated users to upload products" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to read products" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update their products" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete their products" ON storage.objects;

-- 3. 删除 uploads bucket 中的所有文件（如果有）
DELETE FROM storage.objects WHERE bucket_id = 'uploads';

-- 4. 删除 products bucket 中的所有文件（如果有）
DELETE FROM storage.objects WHERE bucket_id = 'products';

-- 5. 删除 uploads bucket
DELETE FROM storage.buckets WHERE id = 'uploads';

-- 6. 删除 products bucket
DELETE FROM storage.buckets WHERE id = 'products';

-- 7. 确认只保留 documents bucket
DO $$
DECLARE
  bucket_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO bucket_count FROM storage.buckets;
  
  IF bucket_count = 1 THEN
    RAISE NOTICE '✅ 清理完成：只保留 documents bucket';
  ELSE
    RAISE WARNING '⚠️ 发现 % 个 buckets，预期只有 1 个', bucket_count;
  END IF;
END $$;

-- 8. 查看剩余的 buckets（移除 public 列以兼容不同版本）
SELECT 
  id,
  name,
  created_at,
  updated_at
FROM storage.buckets
ORDER BY created_at;

-- =====================================================
-- 说明
-- =====================================================
-- 注意：由于权限限制，无法给 storage.buckets 表添加注释
-- Storage Buckets 配置：
-- - documents: 唯一的文件存储桶，用于所有业务文档
-- - 已删除：uploads, products（不再需要）
-- 
-- 所有文件上传功能统一使用 documents bucket。
