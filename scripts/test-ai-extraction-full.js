#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');

async function testFullExtraction() {
  console.log('🧪 完整测试AI产品提取功能...');
  
  try {
    // 1. 检查环境变量
    console.log('\n🔑 检查环境变量...');
    await checkEnvironment();
    
    // 2. 检查项目文档
    console.log('\n📁 检查项目文档...');
    const projectId = await getFirstProject();
    if (!projectId) {
      console.log('❌ 没有找到项目，请先创建项目');
      return;
    }
    
    const documents = await getProjectDocuments(projectId);
    if (documents.length === 0) {
      console.log('❌ 项目中没有文档，请先上传文档');
      return;
    }
    
    console.log(`✅ 找到项目 ${projectId}，包含 ${documents.length} 个文档`);
    
    // 3. 测试AI Agent调用
    console.log('\n🤖 测试AI Agent调用...');
    await testAIAgentCall(projectId, documents[0]);
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

async function checkEnvironment() {
  const required = ['AI_API_KEY', 'AI_BASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`缺少环境变量: ${missing.join(', ')}`);
  }
  
  console.log('✅ 环境变量检查通过');
}

async function getFirstProject() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', "SELECT id FROM projects LIMIT 1;"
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
        const match = output.match(/([a-f0-9-]{36})/);
        resolve(match ? match[1] : null);
      } else {
        reject(new Error('获取项目失败'));
      }
    });
  });
}

async function getProjectDocuments(projectId) {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT id, name, type FROM files 
        WHERE scope = 'project' 
        AND ref_id = '${projectId}'
        AND type IN (
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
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
        const lines = output.trim().split('\n');
        const dataLine = lines.find(line => /^[a-f0-9]/.test(line.trim()));
        if (dataLine) {
          const [id, ...nameParts] = dataLine.trim().split('|');
          const name = nameParts.join('|').trim();
          resolve([{ id: id.trim(), name }]);
        } else {
          resolve([]);
        }
      } else {
        reject(new Error('获取文档失败'));
      }
    });
  });
}

async function testAIAgentCall(projectId, document) {
  console.log(`📄 测试文档: ${document.name}`);
  
  // 模拟API调用
  const testPayload = {
    document_ids: [document.id],
    quality_threshold: 0.6,
    update_existing: false,
    auto_save: false, // 测试时不保存
    document_types: []
  };
  
  console.log('📋 测试参数:', JSON.stringify(testPayload, null, 2));
  console.log('💡 请在浏览器中访问项目页面，点击"AI 导入产品数据"按钮进行测试');
  console.log(`🔗 项目URL: http://localhost:3000/projects/${projectId}`);
  
  console.log('\n✅ 测试准备完成！');
}

testFullExtraction();
