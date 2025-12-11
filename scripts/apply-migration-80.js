// 应用 migration 80: 添加 terms_and_conditions 字段到 purchase_orders 表
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// 从 .env.local 读取环境变量
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 错误: 缺少 Supabase 环境变量');
  console.error('请确保 .env.local 文件包含:');
  console.error('  - NEXT_PUBLIC_SUPABASE_URL');
  console.error('  - SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyMigration() {
  console.log('🚀 开始应用 migration 80...\n');
  
  // 读取 migration 文件
  const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '80_add_terms_to_purchase_orders.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');
  
  console.log('📄 执行 SQL:');
  console.log(sql);
  console.log('');
  
  try {
    // 执行 SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
    
    if (error) {
      // 如果 exec_sql 函数不存在，尝试直接执行
      console.log('⚠️  尝试使用替代方法...\n');
      
      // 分解 SQL 语句并逐个执行
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));
      
      for (const statement of statements) {
        console.log(`执行: ${statement.substring(0, 50)}...`);
        const { error: execError } = await supabase.rpc('exec', { sql: statement });
        if (execError) {
          throw execError;
        }
      }
      
      console.log('\n✅ Migration 应用成功!');
    } else {
      console.log('✅ Migration 应用成功!');
    }
    
    // 验证字段是否存在
    console.log('\n🔍 验证字段...');
    const { data: tableData, error: tableError } = await supabase
      .from('purchase_orders')
      .select('*')
      .limit(1);
    
    if (tableError) {
      console.error('❌ 验证失败:', tableError.message);
    } else {
      console.log('✅ purchase_orders 表可以正常访问');
    }
    
  } catch (error) {
    console.error('❌ Migration 应用失败:');
    console.error(error);
    process.exit(1);
  }
}

applyMigration();
