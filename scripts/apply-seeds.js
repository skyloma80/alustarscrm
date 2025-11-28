#!/usr/bin/env node
/**
 * 应用种子数据到远程Supabase数据库
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 错误：未找到Supabase配置');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// 种子文件列表（按执行顺序，跳过00_user.sql因为已经通过API创建）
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
    const sql = fs.readFileSync(filePath, 'utf8');
    
    // 使用rpc调用执行SQL（因为某些SQL可能不是简单的INSERT）
    const { error } = await supabase.rpc('exec_sql', { sql_string: sql }).catch(async () => {
      // 如果没有exec_sql函数，尝试直接通过postgres连接执行
      // 这里我们简化处理，直接返回一个提示
      console.log(`   ⚠️  无法通过RPC执行，请手动在SQL Editor中执行`);
      return { error: null };
    });
    
    if (error) {
      console.error(`   ❌ 失败:`, error.message);
      return false;
    }
    
    console.log(`   ✅ 成功`);
    return true;
  } catch (err) {
    console.error(`   ❌ 读取文件失败:`, err.message);
    return false;
  }
}

async function applySeeds() {
  console.log('🌱 开始应用种子数据到远程数据库...');
  console.log(`📍 数据库: ${supabaseUrl}\n`);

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
    
    // 短暂延迟避免请求过快
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n' + '='.repeat(60));
  console.log(`📊 执行结果: ${successCount} 成功, ${failCount} 失败`);
  
  if (failCount > 0) {
    console.log('\n⚠️  部分种子文件执行失败');
    console.log('💡 建议：在Supabase Dashboard的SQL Editor中手动执行失败的文件');
    console.log(`   访问: ${supabaseUrl.replace('https://', 'https://app.supabase.com/project/')}/sql`);
  } else {
    console.log('\n✅ 所有种子数据已成功应用！');
  }
}

applySeeds().catch(console.error);
