-- ==================== 创建 Products 存储桶 ====================
-- 生成时间：2025-11-26
-- 用于存储产品图片和文档

-- ==================== 创建存储桶 ====================

-- 创建 products 存储桶（用于产品图片和文档）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'products', 
    'products', 
    true,  -- 公开访问，方便产品图片展示
    104857600, -- 100MB limit
    NULL -- 允许所有类型，在应用层通过黑名单控制
)
ON CONFLICT (id) DO UPDATE SET
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types,
    public = EXCLUDED.public;

-- ==================== 存储策略 ====================

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Allow authenticated users to view product files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload product files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update product files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete product files" ON storage.objects;

-- 允许所有认证用户查看产品文件（因为桶是公开的，此策略主要用于一致性）
CREATE POLICY "Allow authenticated users to view product files"
ON storage.objects FOR SELECT
USING (bucket_id = 'products' AND auth.role() = 'authenticated');

-- 允许所有认证用户上传产品文件
CREATE POLICY "Allow authenticated users to upload product files"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'products' AND auth.role() = 'authenticated');

-- 允许所有认证用户更新产品文件
CREATE POLICY "Allow authenticated users to update product files"
ON storage.objects FOR UPDATE
USING (bucket_id = 'products' AND auth.role() = 'authenticated');

-- 允许所有认证用户删除产品文件
CREATE POLICY "Allow authenticated users to delete product files"
ON storage.objects FOR DELETE
USING (bucket_id = 'products' AND auth.role() = 'authenticated');

-- ==================== 验证创建 ====================

DO $$
DECLARE
    bucket_count INTEGER;
    bucket_size BIGINT;
    bucket_public BOOLEAN;
BEGIN
    -- 检查存储桶是否存在
    SELECT COUNT(*), MAX(file_size_limit), bool_or(public) 
    INTO bucket_count, bucket_size, bucket_public
    FROM storage.buckets 
    WHERE id = 'products';
    
    IF bucket_count > 0 THEN
        RAISE NOTICE '=== Products 存储桶配置完成 ===';
        RAISE NOTICE '✅ products 存储桶已创建';
        RAISE NOTICE '文件大小限制: % MB', (bucket_size / 1024 / 1024);
        RAISE NOTICE '公开访问: %', bucket_public;
        RAISE NOTICE 'MIME类型限制: 无（采用应用层白名单控制）';
        RAISE NOTICE '';
        RAISE NOTICE '用途:';
        RAISE NOTICE '- 产品图片';
        RAISE NOTICE '- 产品文档（规格书、证书等）';
    ELSE
        RAISE WARNING '⚠️ products 存储桶创建失败';
    END IF;
END $$;
