#!/usr/bin/env node

const { spawn } = require('child_process');

async function checkAgentPrompts() {
  return new Promise((resolve, reject) => {
    console.log('🔍 检查AI Agent提示词...');
    
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          ap.system_prompt,
          ap.user_prompt_template,
          ap.is_active,
          aa.name as agent_name
        FROM agent_prompts ap
        JOIN ai_agents aa ON ap.agent_id = aa.id
        WHERE aa.name = 'document_product_extractor' AND ap.is_active = true;
      `
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        console.log('✅ 提示词查询完成');
        resolve();
      } else {
        console.error(`❌ 提示词查询失败，退出码: ${code}`);
        reject(new Error('查询失败'));
      }
    });
    
    psql.on('error', (err) => {
      console.error('❌ 执行查询时出错:', err.message);
      reject(err);
    });
  });
}

checkAgentPrompts().catch(console.error);
