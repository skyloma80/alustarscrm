#!/usr/bin/env node

const { spawn } = require('child_process');

async function checkAgentStatus() {
  console.log('🔍 详细检查AI Agent状态...');
  
  try {
    await checkAIAgentDetails();
    await checkAgentPrompts();
    await checkEnvironmentVariables();
    
  } catch (error) {
    console.error('❌ 检查失败:', error.message);
  }
}

async function checkAIAgentDetails() {
  return new Promise((resolve, reject) => {
    console.log('\n🤖 AI Agent详细信息:');
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          id,
          name,
          display_name,
          status,
          ai_provider,
          ai_model,
          ai_temperature,
          ai_max_tokens,
          created_at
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
        resolve();
      } else {
        reject(new Error('AI Agent详情检查失败'));
      }
    });
  });
}

async function checkAgentPrompts() {
  return new Promise((resolve, reject) => {
    console.log('\n💬 AI Agent提示词状态:');
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          ap.id,
          ap.is_active,
          ap.version,
          LENGTH(ap.system_prompt) as system_prompt_length,
          LENGTH(ap.user_prompt_template) as user_prompt_length,
          ap.created_at
        FROM agent_prompts ap
        JOIN ai_agents aa ON ap.agent_id = aa.id
        WHERE aa.name = 'document_product_extractor'
        ORDER BY ap.created_at DESC;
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
        resolve();
      } else {
        reject(new Error('提示词检查失败'));
      }
    });
  });
}

async function checkEnvironmentVariables() {
  return new Promise((resolve, reject) => {
    console.log('\n🔑 环境变量检查:');
    
    const envVars = [
      'AI_API_KEY',
      'AI_BASE_URL',
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY'
    ];
    
    envVars.forEach(varName => {
      const value = process.env[varName];
      if (value) {
        console.log(`✅ ${varName}: ${value.substring(0, 10)}...`);
      } else {
        console.log(`❌ ${varName}: 未设置`);
      }
    });
    
    resolve();
  });
}

checkAgentStatus();
