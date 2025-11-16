#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');

async function simpleTest() {
  console.log('🧪 简化测试AI产品提取功能...');
  
  try {
    // 直接检查AI Agent
    console.log('\n🤖 检查AI Agent...');
    await checkAIAgentSimple();
    
    console.log('\n🎉 测试完成！');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

async function checkAIAgentSimple() {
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
          CASE 
            WHEN status = 'active' THEN '✅ 已激活'
            ELSE '❌ 未激活'
          END as status_text
        FROM ai_agents 
        WHERE name = 'document_product_extractor';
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
        console.log(output);
        
        if (output.includes('active') && output.includes('✅')) {
          console.log('✅ AI Agent状态正常');
          resolve();
        } else {
          console.log('❌ AI Agent未激活');
          resolve(); // 不算错误，只是状态问题
        }
      } else {
        reject(new Error('AI Agent检查失败'));
      }
    });
  });
}

simpleTest();
