#!/usr/bin/env node
/**
 * 自动执行所有种子数据到远程Supabase数据库
 * 通过POST-gREST API直接执行SQL
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 错误：未找到Supabase配置');
  process.exit(1);
}

// 从URL中提取项目引用
const projectRef = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];

// 种子文件列表
const seedFiles = [
  '01_config_data.sql',
  '02_suppliers_data.sql',
  '03_customers_data.sql',
  '04_products_data.sql',
  '05_ai_agents_data.sql',
  '06_projects_data.sql',
  '07_system_settings_data.sql',
  '08_ai_agents_data.sql',
  '09_ports_data.sql',
  '10_service_providers_data.sql'
];

function executeSQL(sql) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ query: sql });
    
    const options = {
      hostname: `${projectRef}.supabase.co`,
      port: 443,
      path: '/rest/v1/rpc/exec_sql',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseServiceKey,
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Content-Length': data.length
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(responseData);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(data);
    req.end();
  });
}

async function executeSqlFile(filePath, fileName) {
  try {
    console.log(`\n📄 执行 ${fileName}...`);
    
    // 读取SQL文件
    const sql = fs.readFileSync(filePath, 'utf8');
    
    // 显示文件大小
    const fileSize = fs.statSync(filePath).size;
    console.log(`   文件大小: ${(fileSize / 1024).toFixed(2)} KB`);
    
    // 执行SQL
    await executeSQL(sql);
    
    console.log(`   ✅ 成功`);
    return true;
  } catch (err) {
    console.error(`   ❌ 失败:`, err.message);
    return false;
  }
}

async function applyAllSeeds() {
  console.log('🌱 开始自动应用所有种子数据...');
  console.log(`📍 数据库: ${supabaseUrl}`);
  console.log(`📍 项目: ${projectRef}\n`);

  const seedsDir = path.join(__dirname, '..', 'supabase', 'seeds');
  let successCount = 0;
  let failCount = 0;
  const failedFiles = [];

  // 首先创建exec_sql函数（如果不存在）
  console.log('🔧 检查exec_sql函数...');
  try {
    const createFuncSQL = `
CREATE OR REPLACE FUNCTION exec_sql(sql_string text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  EXECUTE sql_string;
END;
$$;
`;
    await executeSQL(createFuncSQL);
    console.log('   ✅ exec_sql函数已准备\n');
  } catch (err) {
    console.log('   ⚠️  跳过函数创建（可能已存在）\n');
  }

  // 执行所有种子文件
  for (const fileName of seedFiles) {
    const filePath = path.join(seedsDir, fileName);
    
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  文件不存在，跳过: ${fileName}`);
      continue;
    }

    const success = await executeSqlFile(filePath, fileName);
    if (success) {
      successCount++;
    } else {
      failCount++;
      failedFiles.push(fileName);
    }
    
    // 短暂延迟
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n' + '='.repeat(60));
  console.log(`📊 执行结果: ${successCount} 成功, ${failCount} 失败`);
  
  if (failCount > 0) {
    console.log('\n❌ 失败的文件:');
    failedFiles.forEach(f => console.log(`   - ${f}`));
    console.log('\n💡 建议：在Supabase Dashboard的SQL Editor中手动执行失败的文件');
    console.log(`   访问: https://app.supabase.com/project/${projectRef}/sql`);
  } else {
    console.log('\n✅ 所有种子数据已成功应用！');
    console.log('\n🎉 数据库重置完成！现在可以登录测试：');
    console.log('   邮箱: admin@wedomarex.com');
    console.log('   密码: admin123456');
  }
}

applyAllSeeds().catch(err => {
  console.error('\n💥 执行过程出错:', err);
  process.exit(1);
});
