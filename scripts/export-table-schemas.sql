-- =====================================================
-- 导出所有表的完整建表语句
-- 用途：生成干净的表结构定义，便于查看和理解
-- =====================================================

-- 使用方法：
-- 1. 在 Supabase Studio SQL Editor 中运行此脚本
-- 2. 或使用命令行：psql -h localhost -U postgres -d postgres -f export-table-schemas.sql

\echo '========================================='
\echo '开始导出表结构...'
\echo '========================================='

-- 设置输出格式
\pset format unaligned
\pset tuples_only on

-- 导出所有用户表（排除系统表和 Supabase 内部表）
SELECT 
  table_name,
  '-- =====================================================',
  '-- 表: ' || table_name,
  '-- =====================================================',
  pg_get_tabledef(table_name::regclass)
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
  AND table_name NOT LIKE 'pg_%'
  AND table_name NOT LIKE 'sql_%'
  AND table_name NOT IN ('schema_migrations', 'supabase_migrations')
ORDER BY table_name;

-- 导出函数（用于生成完整的 CREATE TABLE 语句）
CREATE OR REPLACE FUNCTION pg_get_tabledef(table_name regclass) 
RETURNS text AS $$
DECLARE
    result text;
    column_def text;
    constraint_def text;
    index_def text;
BEGIN
    -- 获取基本的 CREATE TABLE 语句
    SELECT INTO result
        'CREATE TABLE ' || $1 || ' (' || E'\n' ||
        string_agg(
            '  ' || column_name || ' ' || 
            data_type || 
            CASE 
                WHEN character_maximum_length IS NOT NULL 
                THEN '(' || character_maximum_length || ')'
                WHEN numeric_precision IS NOT NULL 
                THEN '(' || numeric_precision || ',' || numeric_scale || ')'
                ELSE ''
            END ||
            CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
            CASE WHEN column_default IS NOT NULL THEN ' DEFAULT ' || column_default ELSE '' END,
            ',' || E'\n'
        ) || E'\n'
    FROM information_schema.columns
    WHERE table_name = $1::text
    ORDER BY ordinal_position;

    -- 添加主键约束
    SELECT INTO constraint_def
        ',' || E'\n' || '  CONSTRAINT ' || conname || ' PRIMARY KEY (' || 
        string_agg(a.attname, ', ') || ')'
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
    WHERE c.conrelid = $1 AND c.contype = 'p'
    GROUP BY conname;
    
    IF constraint_def IS NOT NULL THEN
        result := result || constraint_def;
    END IF;

    -- 添加唯一约束
    FOR constraint_def IN
        SELECT ',' || E'\n' || '  CONSTRAINT ' || conname || ' UNIQUE (' || 
               string_agg(a.attname, ', ') || ')'
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
        WHERE c.conrelid = $1 AND c.contype = 'u'
        GROUP BY conname
    LOOP
        result := result || constraint_def;
    END LOOP;

    -- 添加外键约束
    FOR constraint_def IN
        SELECT ',' || E'\n' || '  CONSTRAINT ' || c.conname || ' FOREIGN KEY (' || 
               string_agg(a.attname, ', ') || ') REFERENCES ' ||
               (SELECT relname FROM pg_class WHERE oid = c.confrelid) || 
               ' (' || string_agg(af.attname, ', ') || ')'
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
        JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
        WHERE c.conrelid = $1 AND c.contype = 'f'
        GROUP BY c.conname, c.confrelid
    LOOP
        result := result || constraint_def;
    END LOOP;

    result := result || E'\n' || ');';

    -- 添加索引
    FOR index_def IN
        SELECT E'\n' || pg_get_indexdef(indexrelid) || ';'
        FROM pg_index
        WHERE indrelid = $1 AND NOT indisprimary
    LOOP
        result := result || index_def;
    END LOOP;

    RETURN result;
END;
$$ LANGUAGE plpgsql;

\echo '========================================='
\echo '导出完成！'
\echo '========================================='
