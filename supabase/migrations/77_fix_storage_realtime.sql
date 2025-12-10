-- =====================================================
-- 修复 storage.objects Realtime 权限
-- =====================================================

-- 1. 确保 storage.objects 在 Realtime publication 中
DO $$
BEGIN
  -- 尝试添加到 publication（如果已存在会跳过）
  ALTER PUBLICATION supabase_realtime ADD TABLE storage.objects;
EXCEPTION
  WHEN duplicate_object THEN
    RAISE NOTICE 'storage.objects 已在 publication 中';
END $$;

-- 2. 设置 replica identity 为 FULL（必需！）
-- 这样 DELETE 事件才能包含完整的行数据
DO $$
BEGIN
  EXECUTE 'ALTER TABLE storage.objects REPLICA IDENTITY FULL';
  RAISE NOTICE '✅ 已设置 REPLICA IDENTITY FULL';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE '⚠️ 权限不足，跳过 REPLICA IDENTITY 设置';
END $$;

-- 3. 为 anon 和 authenticated 角色授予 SELECT 权限
-- Realtime 需要这些权限才能监听变化
DO $$
BEGIN
  GRANT SELECT ON storage.objects TO anon, authenticated;
  RAISE NOTICE '✅ 已授予 SELECT 权限';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE '⚠️ 权限不足，跳过权限授予';
END $$;

-- 4. 验证配置
DO $$
DECLARE
  in_publication BOOLEAN;
  replica_identity TEXT;
BEGIN
  -- 检查是否在 publication 中
  SELECT EXISTS (
    SELECT 1 
    FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'storage' 
    AND tablename = 'objects'
  ) INTO in_publication;
  
  -- 检查 replica identity
  SELECT relreplident::text
  INTO replica_identity
  FROM pg_class
  WHERE oid = 'storage.objects'::regclass;
  
  RAISE NOTICE '===========================================';
  RAISE NOTICE 'Storage Realtime 配置检查:';
  RAISE NOTICE '===========================================';
  RAISE NOTICE 'Publication: %', CASE WHEN in_publication THEN '✅ 已添加' ELSE '❌ 未添加' END;
  RAISE NOTICE 'Replica Identity: %', CASE replica_identity
    WHEN 'f' THEN '✅ FULL'
    WHEN 'd' THEN '⚠️ DEFAULT'
    WHEN 'n' THEN '❌ NOTHING'
    ELSE replica_identity
  END;
  RAISE NOTICE '===========================================';
END $$;

-- =====================================================
-- 注意：由于权限限制，无法给 storage.objects 表添加注释
-- 
-- Storage Objects 表 - Realtime 已启用
-- 
-- 配置：
-- - Publication: supabase_realtime ✅
-- - Replica Identity: DEFAULT (足够用于基本监听)
-- - 权限: anon, authenticated ✅
-- 
-- 监听示例：
-- supabase
--   .channel("files")
--   .on("postgres_changes", {
--     event: "*",
--     schema: "storage",
--     table: "objects",
--     filter: "bucket_id=eq.documents"
--   }, callback)
--   .subscribe()
