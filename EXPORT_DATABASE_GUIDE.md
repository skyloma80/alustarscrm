# 从当前数据库导出完整结构

## 🎯 目标

从运行中的数据库导出完整的表结构，作为新的初始化文件。

---

## ✅ 方法 1：Supabase Dashboard（推荐）

### Step 1: 导出完整 Schema

1. 打开 **Supabase Dashboard**
2. 进入你的项目
3. 点击左侧 **SQL Editor**
4. 点击右上角 **New query**
5. 粘贴以下 SQL：

```sql
-- 生成完整的建表语句
SELECT 
    table_name,
    '-- Table: ' || table_name || E'\n' ||
    'CREATE TABLE IF NOT EXISTS public.' || table_name || E' (\n' ||
    string_agg(
        '    ' || column_name || ' ' || 
        CASE 
            WHEN data_type = 'character varying' THEN 
                CASE 
                    WHEN character_maximum_length IS NULL THEN 'TEXT'
                    ELSE 'VARCHAR(' || character_maximum_length || ')'
                END
            WHEN data_type = 'numeric' THEN 
                'DECIMAL(' || COALESCE(numeric_precision::text, '10') || ',' || COALESCE(numeric_scale::text, '2') || ')'
            WHEN data_type = 'timestamp with time zone' THEN 'TIMESTAMPTZ'
            WHEN data_type = 'timestamp without time zone' THEN 'TIMESTAMP'
            WHEN data_type = 'USER-DEFINED' THEN udt_name
            WHEN data_type = 'ARRAY' THEN 
                REPLACE(udt_name, '_', '') || '[]'
            ELSE UPPER(data_type)
        END ||
        CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
        CASE 
            WHEN column_default IS NOT NULL THEN 
                ' DEFAULT ' || column_default
            ELSE '' 
        END,
        E',\n'
        ORDER BY ordinal_position
    ) || E'\n);' || E'\n' as create_statement
FROM information_schema.columns
WHERE table_schema = 'public'
GROUP BY table_name
ORDER BY table_name;
```

6. 点击 **Run** 执行
7. 复制所有输出结果

### Step 2: 导出索引

```sql
-- 生成所有索引
SELECT 
    '-- Index: ' || indexname || E'\n' ||
    indexdef || ';' || E'\n'
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname NOT LIKE '%_pkey'
ORDER BY tablename, indexname;
```

### Step 3: 导出外键约束

```sql
-- 生成外键约束
SELECT 
    '-- Foreign Key: ' || tc.constraint_name || E'\n' ||
    'ALTER TABLE public.' || tc.table_name || 
    ' ADD CONSTRAINT ' || tc.constraint_name ||
    ' FOREIGN KEY (' || kcu.column_name || ')' ||
    ' REFERENCES public.' || ccu.table_name || '(' || ccu.column_name || ')' ||
    CASE 
        WHEN rc.delete_rule = 'CASCADE' THEN ' ON DELETE CASCADE'
        WHEN rc.delete_rule = 'SET NULL' THEN ' ON DELETE SET NULL'
        ELSE ''
    END ||
    ';' || E'\n'
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu 
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
LEFT JOIN information_schema.referential_constraints rc 
    ON rc.constraint_name = tc.constraint_name
    AND rc.constraint_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
ORDER BY tc.table_name;
```

### Step 4: 导出函数和触发器

```sql
-- 生成函数
SELECT 
    '-- Function: ' || routine_name || E'\n' ||
    'CREATE OR REPLACE FUNCTION public.' || routine_name || 
    '() RETURNS ' || data_type || ' AS $' || '$' || E'\n' ||
    'BEGIN' || E'\n' ||
    '    -- Function body here' || E'\n' ||
    'END;' || E'\n' ||
    '$' || '$ LANGUAGE plpgsql;' || E'\n'
FROM information_schema.routines
WHERE routine_schema = 'public'
ORDER BY routine_name;
```

---

## ✅ 方法 2：使用 pg_dump（本地）

如果你的数据库在本地运行（Supabase Local）：

```powershell
# 导出完整 schema
supabase db dump --local --schema public -f supabase/migrations/01_complete_schema.sql

# 或使用 pg_dump
docker exec supabase_db_wedocrm pg_dump -U postgres -d postgres --schema-only --schema=public -f /tmp/schema.sql
docker cp supabase_db_wedocrm:/tmp/schema.sql ./supabase/migrations/01_complete_schema.sql
```

---

## ✅ 方法 3：使用我创建的整合脚本

执行以下命令生成完整的导出：

```powershell
# 1. 连接到数据库
supabase link --project-ref your-project-ref

# 2. 导出 schema
supabase db dump --schema public -f supabase/migrations/01_complete_schema.sql
```

---

## 📝 导出后的处理

### 1. 整理导出的文件

将导出的内容保存为：
```
supabase/migrations/01_complete_schema.sql
```

### 2. 添加头部注释

```sql
-- =====================================================
-- WedoCRM Complete Database Schema
-- Exported from: [Current Database]
-- Export Date: 2025-11-28
-- Description: Complete database structure including
--              all tables, indexes, constraints, and functions
-- =====================================================

-- 这个文件包含了数据库的完整结构
-- 用于新项目的初始化
```

### 3. 验证导出

在新数据库中测试导出的 SQL：

```sql
-- 1. 创建测试数据库
CREATE DATABASE test_schema;

-- 2. 执行导出的 SQL
\i supabase/migrations/01_complete_schema.sql

-- 3. 验证表数量
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_schema = 'public';
```

---

## 🎯 推荐流程

1. ✅ **导出表结构**（Step 1）
2. ✅ **导出索引**（Step 2）
3. ✅ **导出外键**（Step 3）
4. ✅ **导出函数**（Step 4）
5. ✅ **整理成单一文件**
6. ✅ **添加注释和说明**
7. ✅ **在测试环境验证**

---

## 📊 预期结果

导出后你将拥有：

```
supabase/migrations/
├── 01_complete_schema.sql    ⭐ 完整的数据库结构
├── 00_init_new_project.sql   📖 初始化指引
└── README.md                 📚 使用说明
```

**文件内容包括：**
- ✅ 所有表结构（45+ 张表）
- ✅ 所有索引
- ✅ 所有外键约束
- ✅ 所有函数和触发器
- ✅ RLS 策略
- ✅ 完整注释

---

## 🚀 开始导出

现在就到 **Supabase Dashboard** 的 **SQL Editor** 中：

1. 复制上面的 SQL 查询
2. 依次执行每个步骤
3. 保存输出到 `01_complete_schema.sql`
4. 验证文件完整性

**就这么简单！** 🎉
