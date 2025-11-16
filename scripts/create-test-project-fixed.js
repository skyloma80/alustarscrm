#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');

async function createTestProjectFixed() {
  console.log('🔧 创建测试项目（修复版）...');
  
  try {
    // 1. 创建测试项目
    console.log('\n📋 创建测试项目...');
    await createTestProject();
    
    // 2. 验证创建结果
    console.log('\n✅ 验证测试数据...');
    await verifyTestData();
    
    console.log('\n🎉 测试项目创建完成！');
    console.log('📂 项目ID: test_project_001');
    console.log('🔗 项目URL: http://localhost:3000/projects/test_project_001');
    console.log('💡 请上传包含产品信息的文档到项目中，然后测试AI提取功能');
    
  } catch (error) {
    console.error('❌ 创建失败:', error.message);
  }
}

async function createTestProject() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        INSERT INTO projects (
          id,
          project_number,
          name,
          customer_id,
          customer_name,
          type,
          status,
          stage,
          priority,
          incoterm,
          port_of_loading,
          port_of_destination,
          currency,
          exchange_rate,
          estimated_value,
          probability,
          tags,
          notes,
          owner_id,
          created_by,
          created_at,
          updated_at
        ) VALUES (
          'test_project_001',
          'TEST-001',
          'AI Product Extraction Test Project',
          (SELECT id FROM customers LIMIT 1),
          'Test Customer',
          'Standard',
          'Active',
          'Inquiry',
          'Normal',
          'FOB',
          'Shanghai',
          'Los Angeles',
          'USD',
          1.0000,
          10000.00,
          50,
          ARRAY['test', 'ai', 'extraction'],
          'Test project for AI product extraction functionality',
          (SELECT id FROM auth.users LIMIT 1),
          (SELECT id FROM auth.users LIMIT 1),
          NOW(),
          NOW()
        ) ON CONFLICT (id) DO NOTHING;
      `
    ], {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    psql.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error('创建测试项目失败'));
      }
    });
  });
}

async function verifyTestData() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          '✅ Projects: ' || COUNT(*) as result
        FROM projects 
        WHERE id = 'test_project_001';
        
        SELECT 
          '✅ AI Agents: ' || COUNT(*) as result  
        FROM ai_agents 
        WHERE status = 'active' AND name = 'document_product_extractor';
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
        console.log('📊 验证结果:');
        console.log(output);
        resolve();
      } else {
        reject(new Error('验证失败'));
      }
    });
  });
}

createTestProjectFixed();
