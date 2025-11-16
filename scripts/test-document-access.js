#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');

async function testDocumentAccess() {
  console.log('🔍 测试文档访问权限修复...');
  
  try {
    // 1. 检查环境变量
    console.log('\n🔑 检查环境变量...');
    checkEnvironmentVariables();
    
    // 2. 检查项目文档
    console.log('\n📁 检查项目文档...');
    await checkProjectDocuments();
    
    console.log('\n🎉 文档访问权限测试完成！');
    console.log('💡 现在可以测试AI产品提取功能了');
    console.log('🔗 访问: http://localhost:3000/projects/test_project_001');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

function checkEnvironmentVariables() {
  const required = [
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXT_PUBLIC_SUPABASE_URL',
    'AI_API_KEY'
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`❌ 缺少环境变量: ${missing.join(', ')}`);
  }
  
  console.log('✅ 关键环境变量已设置:');
  console.log(`   - SUPABASE_SERVICE_ROLE_KEY: ${process.env.SUPABASE_SERVICE_ROLE_KEY.substring(0, 10)}...`);
  console.log(`   - NEXT_PUBLIC_SUPABASE_URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL}`);
  console.log(`   - AI_API_KEY: ${process.env.AI_API_KEY.substring(0, 10)}...`);
}

async function checkProjectDocuments() {
  return new Promise((resolve, reject) => {
    const psql = spawn('psql', [
      '-h', 'localhost',
      '-p', '54322', 
      '-U', 'postgres',
      '-d', 'postgres',
      '-c', `
        SELECT 
          id,
          name,
          type,
          size,
          path,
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
            ) THEN '✅ 支持'
            ELSE '❌ 不支持'
          END as format_support
        FROM files 
        WHERE scope = 'project' 
        ORDER BY created_at DESC 
        LIMIT 5;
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
        console.log('📊 项目文档列表:');
        console.log(output);
        
        if (output.includes('✅ 支持')) {
          console.log('✅ 发现支持格式的文档');
        } else {
          console.log('⚠️  没有发现支持格式的文档');
          console.log('💡 请上传Excel、PDF、Word或图片文件进行测试');
        }
        
        resolve();
      } else {
        reject(new Error('文档检查失败'));
      }
    });
  });
}

testDocumentAccess();
