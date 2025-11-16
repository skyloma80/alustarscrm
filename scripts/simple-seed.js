#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

// 种子文件列表
const seedFiles = [
  '01_config_data.sql',
  '02_suppliers_data.sql',
  '03_customers_data.sql', 
  '04_products_data.sql',
  '06_projects_data.sql',
  '05_ai_agents_data.sql'
];

const seedsDir = path.join(__dirname, '..', 'supabase', 'seeds');

async function executeSeedFile(filename) {
  return new Promise((resolve, reject) => {
    const filePath = path.join(seedsDir, filename);
    
    console.log(`正在执行: ${filename}`);
    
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
        console.log(`✅ ${filename} 执行成功`);
        resolve();
      } else {
        console.error(`❌ ${filename} 执行失败，退出码: ${code}`);
        reject(new Error(`执行失败: ${filename}`));
      }
    });
    
    psql.on('error', (err) => {
      console.error(`❌ 执行 ${filename} 时出错:`, err.message);
      reject(err);
    });
  });
}

async function runSeeds() {
  console.log('🚀 开始执行种子数据...');
  console.log();
  
  try {
    for (let i = 0; i < seedFiles.length; i++) {
      console.log(`[${i + 1}/${seedFiles.length}]`);
      await executeSeedFile(seedFiles[i]);
      console.log();
    }
    
    console.log('🎉 所有种子数据执行完成!');
    
  } catch (error) {
    console.error('💥 种子数据执行失败:', error.message);
    process.exit(1);
  }
}

runSeeds();
