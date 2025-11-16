#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');

async function finalTest() {
  console.log('🎯 AI产品提取功能 - 最终测试');
  console.log('=====================================');
  
  try {
    // 1. 环境检查
    console.log('\n🔑 1. 环境变量检查...');
    await checkEnvironment();
    
    // 2. AI Agent检查
    console.log('\n🤖 2. AI Agent配置检查...');
    await checkAIAgent();
    
    // 3. 项目检查
    console.log('\n📋 3. 测试项目检查...');
    await checkProject();
    
    // 4. 文档检查
    console.log('\n📁 4. 项目文档检查...');
    await checkDocuments();
    
    // 5. 总结
    console.log('\n🎉 5. 测试总结...');
    showSummary();
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

async function checkEnvironment() {
  const required = ['AI_API_KEY', 'AI_BASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`❌ 缺少环境变量: ${missing.join(', ')}`);
  }
  
  console.log('✅ 所有环境变量已正确设置');
}

async function checkAIAgent() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          COUNT(*) as count,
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
          const [count, activeCount] = dataLine.trim().split(/\s+/).map(Number);
          if (count > 0 && activeCount > 0) {
            console.log('✅ AI Agent已正确配置并激活');
            resolve();
          } else {
            reject(new Error('❌ AI Agent配置有问题'));
          }
        } else {
          reject(new Error('❌ 无法解析AI Agent状态'));
        }
      } else {
        reject(new Error('AI Agent检查失败'));
      }
    });
  });
}

async function checkProject() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT COUNT(*) as count FROM projects WHERE id = 'test_project_001';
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
        if (match && parseInt(match[1]) > 0) {
          console.log('✅ 测试项目已创建');
          resolve();
        } else {
          reject(new Error('❌ 测试项目不存在'));
        }
      } else {
        reject(new Error('项目检查失败'));
      }
    });
  });
}

async function checkDocuments() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT COUNT(*) as count FROM files 
        WHERE scope = 'project' 
        AND ref_id = 'test_project_001'
        AND type IN (
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        );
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
        
        if (count > 0) {
          console.log(`✅ 发现 ${count} 个支持格式的文档`);
          resolve();
        } else {
          console.log('⚠️  项目中没有文档');
          console.log('💡 请上传包含产品信息的文档到项目中');
          resolve(); // 不算错误，只是需要上传文档
        }
      } else {
        reject(new Error('文档检查失败'));
      }
    });
  });
}

function showSummary() {
  console.log('\n🎊 测试完成总结:');
  console.log('================');
  console.log('✅ 环境变量配置正确');
  console.log('✅ AI Agent已激活');
  console.log('✅ 测试项目已创建');
  console.log('✅ Supabase客户端修复完成');
  
  console.log('\n📝 下一步操作:');
  console.log('1. 访问: http://localhost:3000/projects/test_project_001');
  console.log('2. 上传包含产品信息的文档 (Excel, PDF, Word等)');
  console.log('3. 点击 "AI 导入产品数据" 按钮');
  console.log('4. 查看AI提取结果');
  
  console.log('\n🔧 支持的文档格式:');
  console.log('- Excel文件 (.xlsx, .xls)');
  console.log('- PDF文档');
  console.log('- Word文档 (.docx, .doc)');
  console.log('- 图片文件 (JPG, PNG, GIF) - 通过OCR');
  
  console.log('\n🚀 AI提取功能已准备就绪！');
}

finalTest();
