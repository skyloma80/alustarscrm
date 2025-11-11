-- =====================================================
-- 修复 Migration 重复键错误
-- 用于解决 "duplicate key value violates unique constraint schema_migrations_pkey"
-- =====================================================

-- 错误说明：
-- 当尝试重新运行 migration 时，schema_migrations 表中已存在该版本记录
-- 导致主键冲突

-- ==================== 解决方案 ====================

-- 方案 1：清空所有 migration 记录（推荐）
-- 适用于：想要重新运行所有 migrations
TRUNCATE TABLE supabase_migrations.schema_migrations CASCADE;

-- 执行此脚本后：
-- 1. 重新运行所有 migrations（通过 Supabase Dashboard 或 CLI）
-- 2. 或使用 supabase db reset 命令（如果是本地环境）

-- =====================================================

-- 方案 2：仅删除特定版本（不推荐）
-- 如果只想重新运行某个特定的 migration
-- 取消下面的注释并替换版本号
-- DELETE FROM supabase_migrations.schema_migrations WHERE version = '003';

-- =====================================================

-- 方案 3：查看当前已执行的 migrations
-- 用于诊断问题
SELECT version, name, statements
FROM supabase_migrations.schema_migrations
ORDER BY version;

-- =====================================================

SELECT 'Migration records cleared. Please re-run your migrations.' as status;
