#!/usr/bin/env node
/**
 * 合并所有种子SQL文件为一个文件
 */

const fs = require('fs');
const path = require('path');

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

const seedsDir = path.join(__dirname, '..', 'supabase', 'seeds');
const outputFile = path.join(__dirname, '..', 'supabase', 'ALL_SEEDS.sql');

console.log('🔄 合并种子文件...\n');

let combinedSQL = `-- ============================================================================
-- WedoCRM 完整种子数据
-- ============================================================================
-- 自动生成于: ${new Date().toISOString()}
-- 包含所有10个种子文件的合并版本
-- ============================================================================
-- 
-- 使用说明：
-- 1. 访问 Supabase Dashboard SQL Editor
-- 2. 复制此文件的全部内容
-- 3. 粘贴到 SQL Editor 并点击 Run
-- 
-- 注意：
-- - auth.users 中的用户已通过 API 创建（admin@wedomarex.com / test@wedomarex.com）
-- - 种子数据引用的用户ID需要与实际创建的用户ID匹配
-- 
-- ============================================================================

-- ============================================================================
-- 00 - 获取当前用户ID并设置变量
-- ============================================================================

DO $$
DECLARE
  admin_user_id UUID;
  test_user_id UUID;
BEGIN
  -- 获取admin用户ID
  SELECT id INTO admin_user_id FROM auth.users WHERE email = 'admin@wedomarex.com';
  
  -- 如果admin用户存在，临时存储ID供后续使用
  IF admin_user_id IS NOT NULL THEN
    RAISE NOTICE '✅ 找到Admin用户: %', admin_user_id;
  ELSE
    RAISE EXCEPTION '❌ 未找到admin@wedomarex.com用户，请先运行: node scripts/create-admin-user.js';
  END IF;
  
  -- 获取test用户ID
  SELECT id INTO test_user_id FROM auth.users WHERE email = 'test@wedomarex.com';
  IF test_user_id IS NOT NULL THEN
    RAISE NOTICE '✅ 找到Test用户: %', test_user_id;
  END IF;
END $$;

`;

for (const fileName of seedFiles) {
  const filePath = path.join(seedsDir, fileName);
  
  if (!fs.existsSync(filePath)) {
    console.log(`⚠️  跳过不存在的文件: ${fileName}`);
    continue;
  }
  
  console.log(`📄 添加: ${fileName}`);
  
  const content = fs.readFileSync(filePath, 'utf8');
  
  combinedSQL += `\n-- ============================================================================\n`;
  combinedSQL += `-- ${fileName}\n`;
  combinedSQL += `-- ============================================================================\n\n`;
  combinedSQL += content;
  combinedSQL += `\n\n`;
}

// 写入文件，使用UTF-8编码
fs.writeFileSync(outputFile, combinedSQL, 'utf8');

const fileSize = fs.statSync(outputFile).size;
console.log(`\n✅ 合并完成！`);
console.log(`📁 输出文件: supabase/ALL_SEEDS.sql`);
console.log(`📊 文件大小: ${(fileSize / 1024).toFixed(2)} KB`);
console.log(`\n💡 下一步：`);
console.log(`   1. 打开 supabase/ALL_SEEDS.sql`);
console.log(`   2. 复制全部内容`);
console.log(`   3. 访问: https://app.supabase.com/project/cdsxsfrlvdmtwzfplsxy/sql`);
console.log(`   4. 粘贴并执行\n`);
