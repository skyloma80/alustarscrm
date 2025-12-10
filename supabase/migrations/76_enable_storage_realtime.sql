-- =====================================================
-- 启用 storage.objects 表的 Realtime 功能
-- =====================================================
-- 这样客户端可以实时监听文件的增删改
-- =====================================================

-- 1. 启用 storage.objects 表的 Realtime 复制
ALTER PUBLICATION supabase_realtime ADD TABLE storage.objects;

-- 2. 验证是否添加成功
DO $$
DECLARE
  table_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 
    FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'storage' 
    AND tablename = 'objects'
  ) INTO table_exists;
  
  IF table_exists THEN
    RAISE NOTICE '✅ storage.objects 已添加到 Realtime 发布';
  ELSE
    RAISE WARNING '⚠️ storage.objects 未能添加到 Realtime 发布';
  END IF;
END $$;

-- =====================================================
-- 说明
-- =====================================================
-- 启用后，客户端可以监听文件的：
-- - INSERT: 上传新文件
-- - UPDATE: 文件元数据更新
-- - DELETE: 删除文件
-- 
-- 使用方式：
-- supabase.channel('files')
--   .on('postgres_changes', {
--     event: '*',
--     schema: 'storage',
--     table: 'objects',
--     filter: 'bucket_id=eq.documents'
--   }, callback)
--   .subscribe()
-- =====================================================
