#!/usr/bin/env node

const { spawn } = require('child_process');

async function checkProjectDocuments(projectId) {
  return new Promise((resolve, reject) => {
    console.log(`🔍 检查项目 ${projectId} 的文档...`);
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `SELECT id, name, type, size, created_at FROM files WHERE scope = 'project' AND ref_id = '${projectId}' ORDER BY created_at DESC;`
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        console.log('✅ 文档查询完成');
        resolve();
      } else {
        console.error(`❌ 文档查询失败，退出码: ${code}`);
        reject(new Error('查询失败'));
      }
    });
    
    psql.on('error', (err) => {
      console.error('❌ 执行查询时出错:', err.message);
      reject(err);
    });
  });
}

// 获取命令行参数中的项目ID
const projectId = process.argv[2];

if (!projectId) {
  console.error('❌ 请提供项目ID');
  console.log('用法: npx node scripts/check-documents.js <项目ID>');
  process.exit(1);
}

checkProjectDocuments(projectId).catch(console.error);
