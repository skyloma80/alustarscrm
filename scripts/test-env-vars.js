#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

console.log('🔍 测试环境变量加载...');

const envVars = [
  'AI_API_KEY',
  'AI_BASE_URL', 
  'AI_MODEL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_APP_URL'
];

let allSet = true;

envVars.forEach(varName => {
  const value = process.env[varName];
  if (value) {
    if (varName.includes('KEY')) {
      console.log(`✅ ${varName}: ${value.substring(0, 10)}...${value.substring(value.length - 4)}`);
    } else {
      console.log(`✅ ${varName}: ${value}`);
    }
  } else {
    console.log(`❌ ${varName}: 未设置`);
    allSet = false;
  }
});

if (allSet) {
  console.log('\n🎉 所有环境变量都已正确设置！');
  console.log('💡 现在可以测试AI产品提取功能了');
} else {
  console.log('\n❌ 部分环境变量未设置，请检查.env.local文件');
}
