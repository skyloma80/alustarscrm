/**
 * 从 complete_schema.sql 中提取并显示指定表的完整结构
 * 使用方法: node scripts/show-table-structure.js [table_name]
 */

const fs = require('fs');
const path = require('path');

const completeSchemaFile = path.join(__dirname, '../supabase/complete_schema.sql');

function showTableStructure(tableName) {
  try {
    if (!fs.existsSync(completeSchemaFile)) {
      console.log('❌ complete_schema.sql 不存在！');
      console.log('📝 运行命令生成: node scripts/export-complete-schema.js');
      return;
    }

    const content = fs.readFileSync(completeSchemaFile, 'utf8');
    const lines = content.split('\n');

    if (!tableName) {
      // 如果没有指定表名，列出所有表
      console.log('📊 数据库中的所有表:\n');
      const tablePattern = /CREATE TABLE (?:IF NOT EXISTS )?(?:public\.)?(\w+)/gi;
      const tables = new Set();
      let match;
      
      while ((match = tablePattern.exec(content)) !== null) {
        tables.add(match[1]);
      }
      
      const sortedTables = Array.from(tables).sort();
      sortedTables.forEach((table, index) => {
        console.log(`   [${index + 1}] ${table}`);
      });
      
      console.log(`\n💡 使用方法: node scripts/show-table-structure.js [table_name]`);
      console.log(`   示例: node scripts/show-table-structure.js products\n`);
      return;
    }

    // 查找表定义
    const createTablePattern = new RegExp(
      `CREATE TABLE (?:IF NOT EXISTS )?(?:public\\.)?${tableName}\\b`,
      'i'
    );
    
    let startIndex = -1;
    for (let i = 0; i < lines.length; i++) {
      if (createTablePattern.test(lines[i])) {
        startIndex = i;
        break;
      }
    }

    if (startIndex === -1) {
      console.log(`❌ 未找到表: ${tableName}`);
      console.log(`\n💡 查看所有可用的表: node scripts/show-table-structure.js\n`);
      return;
    }

    // 提取表定义（直到遇到下一个CREATE TABLE或文件结尾）
    let endIndex = startIndex + 1;
    let braceCount = 0;
    let inTableDef = false;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      
      // 计算括号
      braceCount += (line.match(/\(/g) || []).length;
      braceCount -= (line.match(/\)/g) || []).length;
      
      if (braceCount > 0) {
        inTableDef = true;
      }
      
      // 如果括号平衡且已经在表定义中，说明表定义结束
      if (inTableDef && braceCount === 0) {
        endIndex = i + 1;
        break;
      }
      
      // 避免无限循环
      if (i > startIndex + 500) {
        endIndex = i;
        break;
      }
    }

    // 继续提取后续的索引、触发器、注释等
    for (let i = endIndex; i < Math.min(endIndex + 100, lines.length); i++) {
      const line = lines[i].trim();
      
      // 如果遇到新的CREATE TABLE，停止
      if (/^CREATE TABLE/i.test(line)) {
        break;
      }
      
      // 包含与该表相关的索引、触发器、注释等
      if (
        line.includes(`ON ${tableName}`) ||
        line.includes(`ON public.${tableName}`) ||
        line.includes(`FOR ${tableName}`) ||
        /^CREATE.*INDEX/i.test(line) ||
        /^CREATE.*TRIGGER/i.test(line) ||
        /^COMMENT ON/i.test(line) ||
        /^ALTER TABLE/i.test(line)
      ) {
        endIndex = i + 1;
      }
      
      // 如果是空行且后面不是相关内容，停止
      if (!line && i > endIndex + 3) {
        break;
      }
    }

    const tableDefinition = lines.slice(startIndex, endIndex).join('\n');

    console.log(`\n📊 表结构: ${tableName}\n`);
    console.log('='.repeat(80));
    console.log(tableDefinition);
    console.log('='.repeat(80));
    console.log(`\n✅ 提取了 ${endIndex - startIndex} 行定义\n`);

    // 提取字段信息摘要
    const fieldPattern = /^\s+(\w+)\s+([A-Z][A-Z0-9_()]+)/;
    const fields = [];
    
    for (let i = startIndex; i < endIndex; i++) {
      const match = lines[i].match(fieldPattern);
      if (match && !match[1].match(/^(CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK)/i)) {
        fields.push({ name: match[1], type: match[2] });
      }
    }

    if (fields.length > 0) {
      console.log(`📝 字段列表 (${fields.length} 个字段):\n`);
      fields.forEach((field, index) => {
        console.log(`   [${index + 1}] ${field.name.padEnd(30)} ${field.type}`);
      });
      console.log('');
    }

  } catch (error) {
    console.error('❌ 提取失败:', error.message);
  }
}

// 获取命令行参数
const tableName = process.argv[2];
showTableStructure(tableName);
