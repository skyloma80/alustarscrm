-- ==================== 增加存储桶文件大小限制 ====================
-- 生成时间：2025-11-13
-- 解决文件大小超出限制的问题

-- ==================== 更新存储桶配置 ====================

-- 使用 INSERT...ON CONFLICT 确保存储桶存在并更新配置
-- 增加文件大小限制到100MB，移除MIME类型限制（采用应用层黑名单控制）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents', 
    'documents', 
    false, 
    104857600, -- 100MB limit
    NULL -- 允许所有类型，在应用层通过黑名单控制
)
ON CONFLICT (id) DO UPDATE SET
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ==================== 验证更新 ====================

DO $$
DECLARE
    bucket_count INTEGER;
    bucket_size BIGINT;
BEGIN
    -- 检查存储桶是否存在
    SELECT COUNT(*), MAX(file_size_limit) 
    INTO bucket_count, bucket_size
    FROM storage.buckets 
    WHERE id = 'documents';
    
    IF bucket_count > 0 THEN
        RAISE NOTICE '=== 存储桶配置更新完成 ===';
        RAISE NOTICE '✅ documents 存储桶已配置';
        RAISE NOTICE '文件大小限制: % MB', (bucket_size / 1024 / 1024);
        RAISE NOTICE 'MIME类型限制: 无（采用应用层黑名单控制）';
        RAISE NOTICE '';
        RAISE NOTICE '文件类型控制策略:';
        RAISE NOTICE '- 采用排除法（黑名单）- 在前端验证';
        RAISE NOTICE '- 禁止: 可执行文件和脚本';
        RAISE NOTICE '- 允许: 所有业务文档格式';
    ELSE
        RAISE WARNING '⚠️ 存储桶未找到，请检查配置';
    END IF;
END $$;
