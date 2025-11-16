#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');

async function checkRPCFunction() {
  console.log('🔍 检查get_active_agent_prompt RPC函数...');
  
  try {
    await checkFunctionExists();
    await testDirectQuery();
    
  } catch (error) {
    console.error('❌ 检查失败:', error.message);
  }
}

async function checkFunctionExists() {
  return new Promise((resolve, reject) => {
    console.log('\n🔧 检查RPC函数是否存在...');
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          proname,
          prosrc
        FROM pg_proc 
        WHERE proname = 'get_active_agent_prompt';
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
        console.log('📊 RPC函数检查结果:');
        console.log(output);
        
        if (output.includes('get_active_agent_prompt')) {
          console.log('✅ RPC函数存在');
        } else {
          console.log('❌ RPC函数不存在，需要创建');
        }
        resolve();
      } else {
        reject(new Error('RPC函数检查失败'));
      }
    });
  });
}

async function testDirectQuery() {
  return new Promise((resolve, reject) => {
    console.log('\n📋 直接查询活跃提示词...');
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          ap.id,
          ap.system_prompt,
          ap.user_prompt_template,
          ap.prompt_variables,
          ap.version,
          ap.is_active
        FROM agent_prompts ap
        JOIN ai_agents aa ON ap.agent_id = aa.id
        WHERE aa.name = 'document_product_extractor' 
        AND ap.is_active = true
        LIMIT 1;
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
        console.log('📊 直接查询结果:');
        if (output.includes('document_product_extractor')) {
          console.log('✅ 找到活跃提示词');
          console.log('💡 问题可能在RPC函数，建议修改AI Agent服务使用直接查询');
        } else {
          console.log('❌ 没有找到活跃提示词');
        }
        console.log(output);
        resolve();
      } else {
        reject(new Error('直接查询失败'));
      }
    });
  });
}

checkRPCFunction();
