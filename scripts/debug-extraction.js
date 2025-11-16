#!/usr/bin/env node

const { spawn } = require('child_process');

async function debugExtraction(projectId) {
  console.log('🔍 调试产品提取功能...');
  
  // 1. 检查项目是否存在
  await checkProjectExists(projectId);
  
  // 2. 检查项目文档
  await checkProjectDocuments(projectId);
  
  // 3. 检查AI Agent
  await checkAIAgent();
  
  // 4. 检查AI Agent提示词
  await checkAgentPrompts();
}

async function checkProjectExists(projectId) {
  return new Promise((resolve, reject) => {
    console.log(`\n📋 检查项目 ${projectId} 是否存在...`);
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `SELECT id, name, status FROM projects WHERE id = '${projectId}';`
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error('项目检查失败'));
      }
    });
  });
}

async function checkProjectDocuments(projectId) {
  return new Promise((resolve, reject) => {
    console.log(`\n📁 检查项目文档...`);
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `SELECT 
        id, 
        name, 
        type, 
        size,
        CASE 
          WHEN type IN (
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel',
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'image/jpeg',
            'image/png',
            'image/gif'
          ) THEN '✅ 支持的格式'
          ELSE '❌ 不支持的格式'
        END as format_status
      FROM files 
      WHERE scope = 'project' AND ref_id = '${projectId}' 
      ORDER BY created_at DESC;`
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error('文档检查失败'));
      }
    });
  });
}

async function checkAIAgent() {
  return new Promise((resolve, reject) => {
    console.log(`\n🤖 检查AI Agent...`);
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `SELECT 
        name, 
        display_name, 
        status,
        ai_provider,
        ai_model,
        CASE 
          WHEN status = 'active' THEN '✅ 已激活'
          ELSE '❌ 未激活'
        END as status_check
      FROM ai_agents 
      WHERE name = 'document_product_extractor';`
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error('AI Agent检查失败'));
      }
    });
  });
}

async function checkAgentPrompts() {
  return new Promise((resolve, reject) => {
    console.log(`\n💬 检查AI Agent提示词...`);
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `SELECT 
        CASE 
          WHEN COUNT(*) > 0 THEN '✅ 存在活跃提示词'
          ELSE '❌ 没有活跃提示词'
        END as prompt_status,
        COUNT(*) as prompt_count
      FROM agent_prompts ap
      JOIN ai_agents aa ON ap.agent_id = aa.id
      WHERE aa.name = 'document_product_extractor' AND ap.is_active = true;`
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        console.log('\n🎯 调试完成！');
        resolve();
      } else {
        reject(new Error('提示词检查失败'));
      }
    });
  });
}

// 获取命令行参数中的项目ID
const projectId = process.argv[2];

if (!projectId) {
  console.error('❌ 请提供项目ID');
  console.log('用法: npx node scripts/debug-extraction.js <项目ID>');
  console.log('示例: npx node scripts/debug-extraction.js proj_machinery_2024_002');
  process.exit(1);
}

debugExtraction(projectId).catch(console.error);
