-- ==================== 修复存储桶 RLS 策略 ====================
-- 生成时间：2025-11-13
-- 修复存储桶的 RLS 策略问题

-- ==================== 确保存储桶存在 ====================

-- 插入documents存储桶（如果不存在）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents', 
    'documents', 
    false, 
    52428800, -- 50MB limit
    ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/csv',
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/csv',
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp'
    ];

-- ==================== 删除现有存储策略（如果存在）====================

-- 删除可能存在的旧策略（所有可能的策略名称变体）
DROP POLICY IF EXISTS "Allow authenticated users to view documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update their own documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete their own documents" ON storage.objects;

-- ==================== 创建存储桶 RLS 策略 ====================

-- 1. 允许认证用户查看documents桶中的文件
CREATE POLICY "Allow authenticated users to view documents" ON storage.objects
    FOR SELECT 
    USING (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    );

-- 2. 允许认证用户上传文件到documents桶
CREATE POLICY "Allow authenticated users to upload documents" ON storage.objects
    FOR INSERT 
    WITH CHECK (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    );

-- 3. 允许认证用户更新documents桶中的文件
CREATE POLICY "Allow authenticated users to update documents" ON storage.objects
    FOR UPDATE 
    USING (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    )
    WITH CHECK (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    );

-- 4. 允许认证用户删除documents桶中的文件
CREATE POLICY "Allow authenticated users to delete documents" ON storage.objects
    FOR DELETE 
    USING (
        bucket_id = 'documents' AND 
        auth.role() = 'authenticated'
    );

-- ==================== 验证策略 ====================

-- 显示当前的存储桶信息
DO $$
BEGIN
    RAISE NOTICE '=== 存储桶信息 ===';
    RAISE NOTICE '存储桶ID: documents';
    RAISE NOTICE '文件大小限制: 50MB';
    RAISE NOTICE '允许的MIME类型: PDF, Excel, Word, CSV, 图片等';
    RAISE NOTICE '';
    RAISE NOTICE '=== 已创建的存储策略 ===';
    RAISE NOTICE '1. 查看文件: 所有认证用户';
    RAISE NOTICE '2. 上传文件: 所有认证用户';
    RAISE NOTICE '3. 更新文件: 所有认证用户';
    RAISE NOTICE '4. 删除文件: 所有认证用户';
    RAISE NOTICE '';
    RAISE NOTICE '✅ 存储桶RLS策略修复完成！';
END $$;
