#!/usr/bin/env node

const { spawn } = require('child_process');

async function testAIExtraction() {
  console.log('🧪 测试AI产品提取功能...');
  
  try {
    // 1. 检查是否有支持格式的文档
    console.log('\n📋 检查支持的文档...');
    const hasDocuments = await checkSupportedDocuments();
    
    if (!hasDocuments) {
      console.log('\n❌ 问题诊断：项目中没有支持格式的文档');
      console.log('💡 解决方案：');
      console.log('1. 上传Excel文件 (.xlsx, .xls)');
      console.log('2. 上传PDF文档');
      console.log('3. 上传Word文档 (.docx, .doc)');
      console.log('4. 上传图片文件 (JPG, PNG, GIF)');
      return;
    }
    
    // 2. 检查AI Agent配置
    console.log('\n🤖 检查AI Agent配置...');
    const agentConfigured = await checkAIAgentConfig();
    
    if (!agentConfigured) {
      console.log('\n❌ 问题诊断：AI Agent配置有问题');
      console.log('💡 解决方案：运行种子数据导入');
      console.log('npm run seeds:import');
      return;
    }
    
    console.log('\n✅ 基础配置检查通过');
    console.log('🔍 可能的问题：');
    console.log('1. 文档内容格式不符合AI提取要求');
    console.log('2. 文档中没有明确的产品信息');
    console.log('3. AI API密钥配置问题');
    console.log('4. 文档解析失败');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

async function checkSupportedDocuments() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT COUNT(*) as count FROM files 
        WHERE scope = 'project' 
        AND type IN (
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/png',
          'image/gif'
        )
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
        const match = output.match(/(\d+)/);
        const count = match ? parseInt(match[1]) : 0;
        console.log(`📊 发现 ${count} 个支持格式的文档`);
        resolve(count > 0);
      } else {
        reject(new Error('文档检查失败'));
      }
    });
  });
}

async function checkAIAgentConfig() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          COUNT(*) as agent_count,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_count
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
        const lines = output.trim().split('\n');
        const dataLine = lines.find(line => /^\d/.test(line.trim()));
        if (dataLine) {
          const [agentCount, activeCount] = dataLine.trim().split(/\s+/).map(Number);
          console.log(`🤖 AI Agent: ${agentCount}个配置, ${activeCount}个激活`);
          resolve(agentCount > 0 && activeCount > 0);
        } else {
          resolve(false);
        }
      } else {
        reject(new Error('AI Agent检查失败'));
      }
    });
  });
}

testAIExtraction();
