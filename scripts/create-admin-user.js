#!/usr/bin/env node
/**
 * 在Supabase中创建管理员用户
 * 使用Supabase Management API而不是直接操作auth.users表
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 错误：未找到Supabase配置');
  console.error('请确保.env.local文件中包含：');
  console.error('  - NEXT_PUBLIC_SUPABASE_URL');
  console.error('  - SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createAdminUser() {
  console.log('🚀 开始创建管理员用户...\n');

  // 创建admin账号
  const { data: adminData, error: adminError } = await supabase.auth.admin.createUser({
    email: 'admin@wedomarex.com',
    password: 'admin123456',
    email_confirm: true,
    user_metadata: {
      name: 'Admin User',
      role: 'admin'
    }
  });

  if (adminError) {
    if (adminError.message.includes('already registered')) {
      console.log('ℹ️  Admin账号已存在，跳过创建');
    } else {
      console.error('❌ 创建Admin账号失败:', adminError.message);
    }
  } else {
    console.log('✅ Admin账号已创建');
    console.log('   邮箱: admin@wedomarex.com');
    console.log('   密码: admin123456');
    console.log('   用户ID:', adminData.user.id);
  }

  console.log('');

  // 创建测试用户
  const { data: testData, error: testError } = await supabase.auth.admin.createUser({
    email: 'test@wedomarex.com',
    password: 'test123456',
    email_confirm: true,
    user_metadata: {
      name: 'Test User',
      role: 'user'
    }
  });

  if (testError) {
    if (testError.message.includes('already registered')) {
      console.log('ℹ️  测试用户已存在，跳过创建');
    } else {
      console.error('❌ 创建测试用户失败:', testError.message);
    }
  } else {
    console.log('✅ 测试用户已创建');
    console.log('   邮箱: test@wedomarex.com');
    console.log('   密码: test123456');
    console.log('   用户ID:', testData.user.id);
  }

  console.log('\n✅ 用户创建完成！');
}

createAdminUser().catch(console.error);
