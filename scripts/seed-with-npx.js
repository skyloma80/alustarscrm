#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('==============================================');
console.log('       WedoCRM Seed Data Import (NPX)');
console.log('==============================================');
console.log();

// 种子文件执行顺序
const seedFiles = [
  '01_config_data.sql',
  '02_suppliers_data.sql', 
  '03_customers_data.sql',
  '04_products_data.sql',
  '06_projects_data.sql',
  '05_ai_agents_data.sql'
];

const seedsDir = path.join(__dirname, '..', 'supabase', 'seeds');

// 检查种子文件是否存在
console.log('检查种子文件...');
for (const file of seedFiles) {
  const filePath = path.join(seedsDir, file);
  if (!fs.existsSync(filePath)) {
    console.error(`错误: 种子文件不存在: ${file}`);
    process.exit(1);
  }
}

// 执行种子文件
console.log('开始导入种子数据...');
console.log();

seedFiles.forEach((file, index) => {
  try {
    console.log(`[${index + 1}/${seedFiles.length}] 导入 ${file}...`);
    
    const filePath = path.join(seedsDir, file);
    
    // 使用supabase CLI执行SQL文件
    execSync(`npx supabase db reset --db-url postgresql://postgres:postgres@localhost:54322/postgres`, {
      stdio: 'pipe'
    });
    
    // 或者使用psql (如果supabase CLI不可用)
    const command = `psql -h localhost -p 54322 -U postgres -d postgres -f "${filePath}"`;
    
    execSync(command, {
      env: { ...process.env, PGPASSWORD: 'postgres' },
      stdio: 'inherit'
    });
    
    console.log(`✅ ${file} 导入成功`);
    
  } catch (error) {
    console.error(`❌ 导入 ${file} 失败:`, error.message);
    process.exit(1);
  }
});

console.log();
console.log('==============================================');
console.log('         种子数据导入完成!');
console.log('==============================================');
console.log();
console.log('导入的数据包括:');
console.log('- 配置数据');
console.log('- 2个供应商及联系人');
console.log('- 2个客户及联系人');
console.log('- 2个产品及分类');
console.log('- 2个不同阶段的项目');
console.log('- AI Agent配置');
console.log();
console.log('管理员用户注册');
console.log('==============================================');
console.log();
console.log('请通过应用注册管理员用户:');
console.log('1. 访问注册页面');
console.log('2. 点击"填充管理员凭据"按钮');
console.log('3. 邮箱: admin@alustars.com');
console.log('4. 密码: admin123');
console.log();
console.log('现在可以测试所有模块了');
