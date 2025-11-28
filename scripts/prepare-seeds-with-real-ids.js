#!/usr/bin/env node
/**
 * 生成带有实际用户ID的种子数据文件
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
  auth: { autoRefreshToken: false, persistSession: false }
});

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

async function main() {
  console.log('🔍 查询实际用户ID...\n');
  
  // 获取admin用户的实际ID
  const { data: users, error } = await supabase.auth.admin.listUsers();
  
  if (error) {
    console.error('❌ 查询用户失败:', error.message);
    process.exit(1);
  }
  
  const adminUser = users.users.find(u => u.email === 'admin@wedomarex.com');
  const testUser = users.users.find(u => u.email === 'test@wedomarex.com');
  
  if (!adminUser) {
    console.error('❌ 未找到admin用户，请先运行: node scripts/create-admin-user.js');
    process.exit(1);
  }
  
  console.log(`✅ Admin用户ID: ${adminUser.id}`);
  if (testUser) {
    console.log(`✅ Test用户ID: ${testUser.id}`);
  }
  
  console.log('\n🔄 生成种子数据文件...\n');
  
  const seedsDir = path.join(__dirname, '..', 'supabase', 'seeds');
  const outputFile = path.join(__dirname, '..', 'supabase', 'ALL_SEEDS.sql');
  
  let combinedSQL = `-- ============================================================================
-- WedoCRM 完整种子数据
-- ============================================================================
-- 自动生成于: ${new Date().toISOString()}
-- 使用实际的用户ID替换硬编码ID
-- 
-- Admin用户: ${adminUser.email} (${adminUser.id})
${testUser ? `-- Test用户: ${testUser.email} (${testUser.id})` : ''}
-- ============================================================================
-- 
-- 使用说明：
-- 1. 访问 Supabase Dashboard SQL Editor
-- 2. 复制此文件的全部内容
-- 3. 粘贴到 SQL Editor 并点击 Run
-- 
-- ============================================================================

`;
  
  // 需要替换的ID映射
  const HARDCODED_ADMIN_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
  const HARDCODED_TEST_ID = 'b1ffcd99-9c0b-4ef8-bb6d-6bb9bd380a22';
  
  for (const fileName of seedFiles) {
    const filePath = path.join(seedsDir, fileName);
    
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  跳过不存在的文件: ${fileName}`);
      continue;
    }
    
    console.log(`📄 处理: ${fileName}`);
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 替换硬编码的用户ID为实际ID
    content = content.replace(new RegExp(HARDCODED_ADMIN_ID, 'g'), adminUser.id);
    if (testUser) {
      content = content.replace(new RegExp(HARDCODED_TEST_ID, 'g'), testUser.id);
    }
    
    combinedSQL += `\n-- ============================================================================\n`;
    combinedSQL += `-- ${fileName}\n`;
    combinedSQL += `-- ============================================================================\n\n`;
    combinedSQL += content;
    combinedSQL += `\n\n`;
  }
  
  // 写入文件
  fs.writeFileSync(outputFile, combinedSQL, 'utf8');
  
  const fileSize = fs.statSync(outputFile).size;
  console.log(`\n✅ 生成完成！`);
  console.log(`📁 输出文件: supabase/ALL_SEEDS.sql`);
  console.log(`📊 文件大小: ${(fileSize / 1024).toFixed(2)} KB`);
  console.log(`\n💡 下一步：`);
  console.log(`   1. 打开 supabase/ALL_SEEDS.sql`);
  console.log(`   2. 复制全部内容`);
  console.log(`   3. 访问: https://app.supabase.com/project/cdsxsfrlvdmtwzfplsxy/sql`);
  console.log(`   4. 粘贴并执行\n`);
}

main().catch(console.error);
