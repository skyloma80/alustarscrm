#!/usr/bin/env node
/**
 * 直接通过Supabase Client执行种子SQL文件
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 错误：未找到Supabase配置');
  process.exit(1);
}

// 从URL中提取项目引用
const projectRef = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];

if (!projectRef) {
  console.error('❌ 无法从URL中提取项目引用');
  process.exit(1);
}

// 种子文件列表（跳过00_user.sql，因为已通过API创建）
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

async function executeSqlFile(filePath, fileName) {
  try {
    console.log(`\n📄 执行 ${fileName}...`);
    
    // 使用psql通过数据库URL直接执行
    const dbUrl = `postgresql://postgres.${projectRef}:${supabaseServiceKey}@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`;
    
    const command = `psql "${dbUrl}" -f "${filePath}"`;
    
    const { stdout, stderr } = await execPromise(command, {
      env: { ...process.env, PGPASSWORD: supabaseServiceKey }
    });
    
    if (stderr && !stderr.includes('NOTICE')) {
      console.error(`   ⚠️  警告:`, stderr);
    }
    
    console.log(`   ✅ 成功`);
    return true;
  } catch (err) {
    // 如果psql不可用，尝试使用supabase CLI
    try {
      console.log(`   尝试使用Supabase CLI...`);
      const command = `supabase db execute --linked --file "${filePath}"`;
      const { stdout, stderr } = await execPromise(command);
      console.log(`   ✅ 成功`);
      return true;
    } catch (cliErr) {
      console.error(`   ❌ 失败:`, err.message);
      return false;
    }
  }
}

async function applySeeds() {
  console.log('🌱 开始应用种子数据到远程数据库...');
  console.log(`📍 数据库: ${supabaseUrl}`);
  console.log(`📍 项目引用: ${projectRef}\n`);

  const seedsDir = path.join(__dirname, '..', 'supabase', 'seeds');
  let successCount = 0;
  let failCount = 0;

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
    }
    
    // 短暂延迟
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n' + '='.repeat(60));
  console.log(`📊 执行结果: ${successCount} 成功, ${failCount} 失败`);
  
  if (failCount > 0) {
    console.log('\n⚠️  部分种子文件执行失败');
    console.log('💡 建议：在Supabase Dashboard的SQL Editor中手动执行失败的文件');
    console.log(`   访问: https://app.supabase.com/project/${projectRef}/sql`);
  } else {
    console.log('\n✅ 所有种子数据已成功应用！');
  }
}

applySeeds().catch(console.error);
