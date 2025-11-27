/**
 * 导出完整的数据库结构
 * 合并所有迁移文件生成完整的建表语句
 */

const fs = require('fs');
const path = require('path');

const migrationsDir = path.join(__dirname, '../supabase/migrations');
const outputFile = path.join(__dirname, '../supabase/complete_schema.sql');

async function exportCompleteSchema() {
  try {
    console.log('📊 开始导出数据库完整结构...\n');

    // 读取所有迁移文件
    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort(); // 按文件名排序确保正确顺序

    console.log(`找到 ${files.length} 个迁移文件\n`);

    let completeSchema = `-- ============================================
-- WedoCRM 数据库完整结构
-- 自动生成时间: ${new Date().toISOString()}
-- ============================================
-- 
-- 此文件包含所有数据库表、函数、触发器的完整定义
-- 按迁移文件顺序合并生成
--
-- ============================================

`;

    // 合并所有迁移文件
    files.forEach((file, index) => {
      console.log(`[${index + 1}/${files.length}] 处理: ${file}`);
      
      const filePath = path.join(migrationsDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      
      completeSchema += `\n-- ============================================\n`;
      completeSchema += `-- 迁移文件: ${file}\n`;
      completeSchema += `-- ============================================\n\n`;
      completeSchema += content;
      completeSchema += `\n\n`;
    });

    // 写入输出文件
    fs.writeFileSync(outputFile, completeSchema, 'utf8');

    console.log(`\n✅ 导出成功！`);
    console.log(`📁 文件位置: ${outputFile}`);
    console.log(`📊 总大小: ${(fs.statSync(outputFile).size / 1024).toFixed(2)} KB`);
    console.log(`📝 包含 ${files.length} 个迁移文件的内容`);

  } catch (error) {
    console.error('❌ 导出失败:', error.message);
    process.exit(1);
  }
}

exportCompleteSchema();
