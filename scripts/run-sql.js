#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// 获取命令行参数
const sqlFile = process.argv[2];

if (!sqlFile) {
  console.error('❌ 请提供SQL文件路径');
  console.log('用法: npx node scripts/run-sql.js <sql文件路径>');
  console.log('示例: npx node scripts/run-sql.js supabase/migrations/13_fix_files_rls_policies.sql');
  process.exit(1);
}

// 检查文件是否存在
const fullPath = path.resolve(sqlFile);
if (!fs.existsSync(fullPath)) {
  console.error(`❌ SQL文件不存在: ${fullPath}`);
  process.exit(1);
}

console.log('🚀 开始执行SQL文件...');
console.log(`📁 文件路径: ${fullPath}`);
console.log();

async function executeSqlFile(filePath) {
  return new Promise((resolve, reject) => {
    console.log(`正在执行: ${path.basename(filePath)}`);
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-f', filePath
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ ${path.basename(filePath)} 执行成功`);
        resolve();
      } else {
        console.error(`❌ ${path.basename(filePath)} 执行失败，退出码: ${code}`);
        reject(new Error(`执行失败: ${path.basename(filePath)}`));
      }
    });
    
    psql.on('error', (err) => {
      console.error(`❌ 执行 ${path.basename(filePath)} 时出错:`, err.message);
      reject(err);
    });
  });
}

async function runSql() {
  try {
    await executeSqlFile(fullPath);
    console.log();
    console.log('🎉 SQL文件执行完成!');
    
  } catch (error) {
    console.error('💥 SQL文件执行失败:', error.message);
    process.exit(1);
  }
}

runSql();
