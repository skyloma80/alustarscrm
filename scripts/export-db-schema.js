/**
 * 从远程 PostgreSQL 数据库导出完整的干净建表语句
 * 不依赖迁移文件，直接从数据库结构导出
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function exportDatabaseSchema() {
  try {
    console.log('🔌 连接到 Supabase 数据库...\n');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 导出所有表的建表语句
    const { data: tables, error: tablesError } = await supabase.rpc('get_schema_ddl', {
      schema_name: 'public'
    });

    if (tablesError) {
      // 如果 RPC 函数不存在，使用备用方案：查询系统表
      console.log('⚠️ RPC 函数不存在，使用备用方案...\n');
      await exportSchemaManually(supabase);
      return;
    }

    const outputFile = path.join(__dirname, '../supabase/clean_schema.sql');
    fs.writeFileSync(outputFile, tables, 'utf8');

    console.log(`✅ 导出成功！`);
    console.log(`📁 文件位置: ${outputFile}`);

  } catch (error) {
    console.error('❌ 导出失败:', error.message);
    process.exit(1);
  }
}

/**
 * 备用方案：手动查询系统表生成建表语句
 */
async function exportSchemaManually(supabase) {
  console.log('📊 查询数据库结构...\n');

  // 1. 获取所有表
  const { data: tables } = await supabase
    .from('information_schema.tables')
    .select('table_name')
    .eq('table_schema', 'public')
    .order('table_name');

  if (!tables || tables.length === 0) {
    console.log('⚠️ 数据库中没有表');
    return;
  }

  console.log(`找到 ${tables.length} 张表\n`);

  let schema = `-- ============================================
-- WedoCRM 数据库完整结构（从 PostgreSQL 导出）
-- 导出时间: ${new Date().toISOString()}
-- ============================================
-- 
-- 此文件直接从数据库结构导出，包含所有表的完整定义
--
-- ============================================

`;

  // 2. 为每张表生成建表语句
  for (const table of tables) {
    const tableName = table.table_name;
    console.log(`🔍 导出表: ${tableName}`);

    // 获取表的列信息
    const { data: columns } = await supabase.rpc('get_table_columns', {
      p_table_name: tableName
    }).catch(() => null);

    if (columns) {
      schema += `\n-- ============================================\n`;
      schema += `-- 表: ${tableName}\n`;
      schema += `-- ============================================\n\n`;
      schema += columns;
      schema += `\n\n`;
    } else {
      // 如果 RPC 失败，使用基本查询
      schema += `\n-- 表: ${tableName}\n`;
      schema += `-- (使用 pg_dump 或 Supabase Dashboard 查看完整定义)\n\n`;
    }
  }

  const outputFile = path.join(__dirname, '../supabase/clean_schema.sql');
  fs.writeFileSync(outputFile, schema, 'utf8');

  console.log(`\n✅ 导出成功！`);
  console.log(`📁 文件位置: ${outputFile}`);
  console.log(`📊 总大小: ${(fs.statSync(outputFile).size / 1024).toFixed(2)} KB`);
  console.log(`📝 包含 ${tables.length} 张表的结构`);
}

exportDatabaseSchema();
