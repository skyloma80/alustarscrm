-- 诊断文件系统完整性

-- 1. 统计 files 表记录
SELECT '📊 Files 表统计' as info;
SELECT COUNT(*) as total_files FROM files;

-- 2. 统计 Storage 对象
SELECT '📦 Storage 对象统计' as info;
SELECT COUNT(*) as total_storage_objects 
FROM storage.objects 
WHERE bucket_id = 'documents';

-- 3. 找出数据库有记录但 Storage 中没有的文件（问题文件）
SELECT '❌ 问题文件（数据库有但 Storage 缺失）' as info;
SELECT 
  f.id,
  f.name,
  f.path,
  f.size,
  f.created_at
FROM files f
LEFT JOIN storage.objects o ON f.path = o.name AND o.bucket_id = 'documents'
WHERE o.name IS NULL
ORDER BY f.created_at DESC;

-- 4. 找出 Storage 有但数据库没有的文件（孤儿文件）
SELECT '⚠️ 孤儿文件（Storage 有但数据库缺失）' as info;
SELECT 
  o.name,
  o.created_at,
  pg_size_pretty(COALESCE((o.metadata->>'size')::bigint, 0)) as size
FROM storage.objects o
LEFT JOIN files f ON o.name = f.path AND o.bucket_id = 'documents'
WHERE f.id IS NULL AND o.bucket_id = 'documents'
ORDER BY o.created_at DESC;

-- 5. 正常文件（数据库和 Storage 都有）
SELECT '✅ 正常文件' as info;
SELECT 
  f.id,
  f.name,
  f.path,
  f.size,
  f.created_at
FROM files f
INNER JOIN storage.objects o ON f.path = o.name AND o.bucket_id = 'documents'
ORDER BY f.created_at DESC
LIMIT 10;
