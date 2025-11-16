#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');

async function createTestData() {
  console.log('🔧 创建测试数据...');
  
  try {
    // 1. 导入基础种子数据
    console.log('\n📥 导入基础种子数据...');
    await importSeedData();
    
    // 2. 验证数据创建
    console.log('\n✅ 验证测试数据...');
    await verifyTestData();
    
    console.log('\n🎉 测试数据创建完成！');
    console.log('💡 现在可以测试AI产品提取功能了');
    
  } catch (error) {
    console.error('❌ 创建失败:', error.message);
  }
}

async function importSeedData() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-f', 'supabase/seeds/01_config_data.sql'
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        // 继续导入其他种子数据
        importProjectsAndDocuments();
      } else {
        reject(new Error('用户数据导入失败'));
      }
    });
  });
}

async function importProjectsAndDocuments() {
  // 导入项目数据
  const psql1 = spawn('psql', [
    '-h', 'localhost',
    '-p', '54322', 
    '-U', 'postgres',
    '-d', 'postgres',
    '-f', 'supabase/seeds/06_projects_data.sql'
  ], {
    env: { ...process.env, PGPASSWORD: 'postgres' },
    stdio: 'inherit'
  });
  
  psql1.on('close', (code) => {
    if (code === 0) {
      // 文档数据需要手动上传，跳过自动导入
      resolve();
    } else {
      reject(new Error('项目数据导入失败'));
    }
  });
}

async function verifyTestData() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          (SELECT COUNT(*) FROM projects) as project_count,
          (SELECT COUNT(*) FROM files WHERE scope = 'project') as document_count,
          (SELECT COUNT(*) FROM ai_agents WHERE status = 'active') as agent_count;
      `
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'pipe'
    });
    
    let output = '';
    psql.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        console.log('📊 数据统计:');
        console.log(output);
        resolve();
      } else {
        reject(new Error('验证失败'));
      }
    });
  });
}

createTestData();
