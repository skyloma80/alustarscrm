-- =====================================================
-- 清理迁移记录脚本
-- =====================================================
-- 用途：删除数据库中冲突的迁移记录
-- 执行位置：Supabase Studio SQL Editor
-- =====================================================

-- 1. 查看当前迁移记录（55之后的）
SELECT version, name, inserted_at 
FROM supabase_migrations.schema_migrations 
WHERE version >= 55
ORDER BY version;

-- 2. 删除冲突的迁移记录（55-60）
-- 这些记录将被重新创建
DELETE FROM supabase_migrations.schema_migrations 
WHERE version IN (55, 56, 57, 58, 59, 60, 61);

-- 3. 验证删除结果
SELECT version, name 
FROM supabase_migrations.schema_migrations 
WHERE version >= 50
ORDER BY version;

-- 应该只看到 50-54 的记录
-- =====================================================
