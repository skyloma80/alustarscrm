/**
 * 从本地 Supabase 导出干净的建表 SQL
 * 在应用所有迁移后运行此脚本
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// 本地 Supabase 连接信息
const SUPABASE_URL = 'http://127.0.0.1:54421';
const SUPABASE_SERVICE_KEY = 'sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function exportSchema() {
  console.log('📊 从本地 Supabase 导出完整架构...\n');

  try {
    // 使用 pg_dump 通过本地数据库连接
    const { execSync } = require('child_process');
    
    const outputPath = path.join(__dirname, '../supabase/complete_schema_local.sql');
    
    console.log('🔍 连接到本地数据库...');
    console.log('📍 postgresql://postgres:postgres@127.0.0.1:54422/postgres\n');
    
    // 使用 pg_dump 导出架构（只包含 public schema）
    const command = `pg_dump "postgresql://postgres:postgres@127.0.0.1:54422/postgres" --schema=public --schema-only --no-owner --no-privileges --no-comments --clean --if-exists`;
    
    console.log('🚀 执行导出...');
    const output = execSync(command, { encoding: 'utf8' });
    
    // 处理输出
    let cleanedSQL = output
      // 移除不需要的注释
      .replace(/^--.*$/gm, '')
      // 移除空行
      .replace(/^\s*\n/gm, '')
      // 移除 SET 语句
      .replace(/^SET .*$/gm, '')
      // 移除 SELECT pg_catalog 语句
      .replace(/^SELECT pg_catalog\..*$/gm, '')
      // 清理多余空行
      .replace(/\n\n\n+/g, '\n\n')
      .trim();
    
    // 添加文件头
    const header = `-- ==================== WedoCRM 完整数据库架构 ====================
-- 从本地 Supabase 导出
-- 生成时间: ${new Date().toISOString()}
-- 包含所有迁移的累积结果
-- 这是一个纯净的建表 SQL，不包含 ALTER 操作
-- =====================================================================

`;
    
    cleanedSQL = header + cleanedSQL;
    
    // 保存到文件
    fs.writeFileSync(outputPath, cleanedSQL, 'utf8');
    
    const stats = fs.statSync(outputPath);
    const fileSizeKB = (stats.size / 1024).toFixed(2);
    const lineCount = cleanedSQL.split('\n').length;
    
    console.log('✅ 导出成功！\n');
    console.log('📁 文件位置:', outputPath);
    console.log('📊 文件大小:', fileSizeKB, 'KB');
    console.log('📄 总行数:', lineCount);
    console.log('\n💡 这个文件包含了所有迁移应用后的最终表结构');
    
  } catch (error) {
    console.error('❌ 导出失败:', error.message);
    console.error('\n💡 提示:');
    console.error('1. 确保本地 Supabase 正在运行: supabase start');
    console.error('2. 确保 PostgreSQL 客户端工具已安装');
    console.error('3. 在 Windows 上可能需要安装 PostgreSQL 或使用 WSL');
    process.exit(1);
  }
}

exportSchema();
