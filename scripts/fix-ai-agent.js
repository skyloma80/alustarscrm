#!/usr/bin/env node

const { spawn } = require('child_process');

async function fixAIAgent() {
  console.log('🔧 修复AI Agent配置...');
  
  try {
    // 1. 重新导入AI Agent种子数据
    console.log('\n📥 重新导入AI Agent配置...');
    await importAIAgentData();
    
    // 2. 验证修复结果
    console.log('\n✅ 验证修复结果...');
    await verifyAIAgent();
    
    console.log('\n🎉 AI Agent修复完成！');
    
  } catch (error) {
    console.error('❌ 修复失败:', error.message);
  }
}

async function importAIAgentData() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-f', 'supabase/seeds/05_ai_agents_data.sql'
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error('AI Agent数据导入失败'));
      }
    });
  });
}

async function verifyAIAgent() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          name,
          display_name,
          status,
          ai_provider,
          ai_model,
          CASE 
            WHEN status = 'active' THEN '✅ 已激活'
            ELSE '❌ 未激活'
          END as status_text
        FROM ai_agents 
        WHERE name = 'document_product_extractor';
      `
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error('验证失败'));
      }
    });
  });
}

fixAIAgent();
