-- ==================== 增加存储桶文件大小限制 ====================
-- 生成时间：2025-11-13
-- 解决文件大小超出限制的问题

-- ==================== 更新存储桶配置 ====================

-- 更新documents存储桶，增加文件大小限制到100MB
UPDATE storage.buckets 
SET 
    file_size_limit = 104857600, -- 100MB (100 * 1024 * 1024)
    allowed_mime_types = ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/csv',
        'text/plain',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/bmp',
        'image/tiff',
        'application/zip',
        'application/x-zip-compressed'
    ]
WHERE id = 'documents';

-- 如果存储桶不存在，则创建它
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents', 
    'documents', 
    false, 
    104857600, -- 100MB limit
    ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/csv',
        'text/plain',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/bmp',
        'image/tiff',
        'application/zip',
        'application/x-zip-compressed'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    file_size_limit = 104857600,
    allowed_mime_types = ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/csv',
        'text/plain',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/bmp',
        'image/tiff',
        'application/zip',
        'application/x-zip-compressed'
    ];

-- ==================== 验证更新 ====================

DO $$
DECLARE
    bucket_info RECORD;
BEGIN
    -- 获取存储桶信息
    SELECT * INTO bucket_info FROM storage.buckets WHERE id = 'documents';
    
    IF bucket_info IS NOT NULL THEN
        RAISE NOTICE '=== 存储桶配置更新完成 ===';
        RAISE NOTICE '存储桶ID: %', bucket_info.id;
        RAISE NOTICE '存储桶名称: %', bucket_info.name;
        RAISE NOTICE '是否公开: %', bucket_info.public;
        RAISE NOTICE '文件大小限制: % MB', (bucket_info.file_size_limit / 1024 / 1024);
        RAISE NOTICE '允许的文件类型数量: %', array_length(bucket_info.allowed_mime_types, 1);
        RAISE NOTICE '';
        RAISE NOTICE '✅ 现在可以上传最大100MB的文件！';
        RAISE NOTICE '';
        RAISE NOTICE '支持的文件类型包括:';
        RAISE NOTICE '- PDF文档';
        RAISE NOTICE '- Excel文件 (.xlsx, .xls)';
        RAISE NOTICE '- Word文档 (.docx, .doc)';
        RAISE NOTICE '- CSV文件';
        RAISE NOTICE '- 文本文件';
        RAISE NOTICE '- 图片文件 (JPG, PNG, GIF, WebP, BMP, TIFF)';
        RAISE NOTICE '- 压缩文件 (ZIP)';
    ELSE
        RAISE NOTICE '❌ 存储桶创建失败！';
    END IF;
END $$;
