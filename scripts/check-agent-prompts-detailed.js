#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');

async function checkAgentPromptsDetailed() {
  console.log('🔍 详细检查AI Agent提示词配置...');
  
  try {
    await checkAgentExists();
    await checkPromptConfiguration();
    await fixPromptIssue();
    
  } catch (error) {
    console.error('❌ 检查失败:', error.message);
  }
}

async function checkAgentExists() {
  return new Promise((resolve, reject) => {
    console.log('\n🤖 检查AI Agent是否存在...');
    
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
          status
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
        console.log('📊 AI Agent信息:');
        console.log(output);
        
        if (output.includes('document_product_extractor')) {
          console.log('✅ AI Agent存在');
          resolve();
        } else {
          reject(new Error('❌ AI Agent不存在'));
        }
      } else {
        reject(new Error('AI Agent检查失败'));
      }
    });
  });
}

async function checkPromptConfiguration() {
  return new Promise((resolve, reject) => {
    console.log('\n💬 检查提示词配置...');
    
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
          ap.created_at,
          aa.name as agent_name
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
        console.log('📊 提示词配置:');
        console.log(output);
        
        if (output.includes('t') && output.includes('document_product_extractor')) {
          console.log('✅ 找到活跃提示词');
          resolve();
        } else {
          console.log('❌ 没有活跃提示词，需要修复');
          resolve(); // 继续执行修复
        }
      } else {
        reject(new Error('提示词检查失败'));
      }
    });
  });
}

async function fixPromptIssue() {
  return new Promise((resolve, reject) => {
    console.log('\n🔧 修复提示词配置...');
    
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
        console.log('✅ 提示词配置修复完成');
        resolve();
      } else {
        reject(new Error('提示词修复失败'));
      }
    });
  });
}

checkAgentPromptsDetailed();
