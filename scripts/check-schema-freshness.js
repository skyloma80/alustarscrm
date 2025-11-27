/**
 * 检查 complete_schema.sql 是否需要更新
 * 对比迁移文件和导出文件的最后修改时间
 */

const fs = require('fs');
const path = require('path');

const migrationsDir = path.join(__dirname, '../supabase/migrations');
const completeSchemaFile = path.join(__dirname, '../supabase/complete_schema.sql');

function checkSchemaFreshness() {
  try {
    // 检查 complete_schema.sql 是否存在
    if (!fs.existsSync(completeSchemaFile)) {
      console.log('❌ complete_schema.sql 不存在！');
      console.log('📝 运行命令生成: node scripts/export-complete-schema.js');
      return false;
    }

    // 获取 complete_schema.sql 的修改时间
    const schemaStats = fs.statSync(completeSchemaFile);
    const schemaTime = schemaStats.mtime;

    console.log(`📊 complete_schema.sql 生成时间: ${schemaTime.toLocaleString('zh-CN')}\n`);

    // 检查所有迁移文件
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .map(file => ({
        name: file,
        path: path.join(migrationsDir, file),
        mtime: fs.statSync(path.join(migrationsDir, file)).mtime
      }))
      .sort((a, b) => b.mtime - a.mtime); // 按修改时间降序

    console.log(`🔍 检查 ${migrationFiles.length} 个迁移文件...\n`);

    // 找出比 complete_schema.sql 更新的迁移文件
    const newerFiles = migrationFiles.filter(file => file.mtime > schemaTime);

    if (newerFiles.length === 0) {
      console.log('✅ complete_schema.sql 是最新的！');
      console.log('📝 所有迁移文件都已包含在内\n');
      return true;
    } else {
      console.log(`⚠️  发现 ${newerFiles.length} 个更新的迁移文件:\n`);
      newerFiles.forEach((file, index) => {
        console.log(`   [${index + 1}] ${file.name}`);
        console.log(`       修改时间: ${file.mtime.toLocaleString('zh-CN')}`);
      });
      console.log('\n🔄 需要重新生成 complete_schema.sql');
      console.log('📝 运行命令: node scripts/export-complete-schema.js\n');
      return false;
    }
  } catch (error) {
    console.error('❌ 检查失败:', error.message);
    return false;
  }
}

// 执行检查
const isFresh = checkSchemaFreshness();
process.exit(isFresh ? 0 : 1);
