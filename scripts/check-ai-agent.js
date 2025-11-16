#!/usr/bin/env node

const { spawn } = require('child_process');

async function checkAIAgent() {
  return new Promise((resolve, reject) => {
    console.log('🔍 检查AI Agent配置...');
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', "SELECT name, display_name, status, description FROM ai_agents WHERE name = 'document_product_extractor';"
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        console.log('✅ AI Agent查询完成');
        resolve();
      } else {
        console.error(`❌ AI Agent查询失败，退出码: ${code}`);
        reject(new Error('查询失败'));
      }
    });
    
    psql.on('error', (err) => {
      console.error('❌ 执行查询时出错:', err.message);
      reject(err);
    });
  });
}

checkAIAgent().catch(console.error);
