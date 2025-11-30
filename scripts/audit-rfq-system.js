/**
 * RFQ系统代码审计脚本
 * 检查API和前端组件是否正确使用 rfq_items 表
 * 使用方法: node scripts/audit-rfq-system.js
 */

const fs = require('fs');
const path = require('path');

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(color, ...args) {
  console.log(colors[color], ...args, colors.reset);
}

// 审计结果
const auditResults = {
  apis: [],
  components: [],
  issues: [],
  summary: {
    totalFiles: 0,
    correctFiles: 0,
    needsFix: 0,
  },
};

/**
 * 检查文件内容
 */
function checkFile(filePath, fileType) {
  const content = fs.readFileSync(filePath, 'utf8');
  const fileName = path.relative(process.cwd(), filePath);
  
  const result = {
    file: fileName,
    type: fileType,
    issues: [],
    usesRfqItems: false,
    usesItemsJsonb: false,
    status: 'unknown',
  };

  // 检查是否使用 rfq_items 表
  if (content.includes('rfq_items')) {
    result.usesRfqItems = true;
  }

  // 检查是否使用 items JSONB 字段（问题模式）
  const jsonbPatterns = [
    /rfq\.items\s*\|\|/,           // rfq.items || fallback
    /data\.items\s*\|\|/,          // data.items || fallback
    /\.from\(['"]rfqs['"]\).*items/,  // 只查询items字段
    /body\.items/,                 // POST body中的items（可能需要）
  ];

  jsonbPatterns.forEach(pattern => {
    if (pattern.test(content)) {
      // 排除注释中的使用
      if (!content.match(pattern)[0].includes('//')) {
        result.usesItemsJsonb = true;
      }
    }
  });

  // 检查是否有回退逻辑
  if (content.includes('rfq_items') && content.includes('|| rfq.items')) {
    result.issues.push({
      type: 'warning',
      message: '存在回退到 items JSONB 的逻辑',
      line: findLineNumber(content, 'rfq_items') || findLineNumber(content, '|| rfq.items'),
    });
  }

  // 检查是否只使用 items JSONB
  if (result.usesItemsJsonb && !result.usesRfqItems) {
    result.issues.push({
      type: 'error',
      message: '仅使用 items JSONB 字段，未使用 rfq_items 表',
      line: findLineNumber(content, 'items'),
    });
  }

  // 检查 API 是否创建 rfq_items 记录
  if (fileType === 'api' && content.includes('POST') && content.includes('rfqs')) {
    if (!content.includes('.from(\'rfq_items\').insert')) {
      result.issues.push({
        type: 'error',
        message: 'POST API 未创建 rfq_items 记录',
      });
    }
  }

  // 检查 API 是否 JOIN rfq_items
  if (fileType === 'api' && content.includes('GET') && content.includes('rfqs')) {
    if (content.includes('.select(') && !content.includes('rfq_items')) {
      result.issues.push({
        type: 'warning',
        message: 'GET API 未 JOIN rfq_items 表',
      });
    }
  }

  // 判断状态
  if (result.issues.length === 0 && result.usesRfqItems) {
    result.status = 'good';
  } else if (result.issues.some(i => i.type === 'error')) {
    result.status = 'error';
  } else if (result.issues.length > 0) {
    result.status = 'warning';
  } else if (!result.usesRfqItems && !result.usesItemsJsonb) {
    result.status = 'unknown';
  }

  return result;
}

/**
 * 查找行号
 */
function findLineNumber(content, searchString) {
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(searchString)) {
      return i + 1;
    }
  }
  return null;
}

/**
 * 递归扫描目录
 */
function scanDirectory(dir, fileType, extensions) {
  if (!fs.existsSync(dir)) {
    return;
  }

  const files = fs.readdirSync(dir);

  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      scanDirectory(filePath, fileType, extensions);
    } else if (extensions.some(ext => file.endsWith(ext))) {
      const result = checkFile(filePath, fileType);
      
      if (fileType === 'api') {
        auditResults.apis.push(result);
      } else {
        auditResults.components.push(result);
      }

      auditResults.summary.totalFiles++;
      if (result.status === 'good') {
        auditResults.summary.correctFiles++;
      } else if (result.status === 'error' || result.status === 'warning') {
        auditResults.summary.needsFix++;
      }
    }
  });
}

/**
 * 打印审计结果
 */
function printResults() {
  console.log('\n' + '='.repeat(80));
  log('cyan', '🔍 RFQ 系统代码审计报告');
  console.log('='.repeat(80) + '\n');

  // API 审计结果
  log('blue', '📡 API 文件审计 (' + auditResults.apis.length + ' 个文件)');
  console.log('-'.repeat(80));
  
  auditResults.apis.forEach(result => {
    const icon = result.status === 'good' ? '✅' : 
                 result.status === 'error' ? '❌' : 
                 result.status === 'warning' ? '⚠️' : '❓';
    
    console.log(`\n${icon} ${result.file}`);
    
    if (result.usesRfqItems) {
      log('green', '  ✓ 使用 rfq_items 表');
    }
    if (result.usesItemsJsonb) {
      log('yellow', '  ⚠ 使用 items JSONB 字段');
    }
    
    result.issues.forEach(issue => {
      const color = issue.type === 'error' ? 'red' : 'yellow';
      const prefix = issue.type === 'error' ? '  ✗' : '  ⚠';
      log(color, `${prefix} ${issue.message}${issue.line ? ' (行 ' + issue.line + ')' : ''}`);
    });
  });

  // 前端组件审计结果
  console.log('\n' + '-'.repeat(80));
  log('blue', '\n🎨 前端组件审计 (' + auditResults.components.length + ' 个文件)');
  console.log('-'.repeat(80));
  
  auditResults.components.forEach(result => {
    const icon = result.status === 'good' ? '✅' : 
                 result.status === 'error' ? '❌' : 
                 result.status === 'warning' ? '⚠️' : '❓';
    
    console.log(`\n${icon} ${result.file}`);
    
    if (result.usesRfqItems) {
      log('green', '  ✓ 使用 rfq_items 数据');
    }
    if (result.usesItemsJsonb) {
      log('yellow', '  ⚠ 使用 items JSONB 字段');
    }
    
    result.issues.forEach(issue => {
      const color = issue.type === 'error' ? 'red' : 'yellow';
      const prefix = issue.type === 'error' ? '  ✗' : '  ⚠';
      log(color, `${prefix} ${issue.message}${issue.line ? ' (行 ' + issue.line + ')' : ''}`);
    });
  });

  // 汇总统计
  console.log('\n' + '='.repeat(80));
  log('cyan', '📊 审计汇总');
  console.log('='.repeat(80) + '\n');
  
  console.log(`  总文件数: ${auditResults.summary.totalFiles}`);
  log('green', `  ✅ 正确文件: ${auditResults.summary.correctFiles}`);
  log('yellow', `  ⚠️  需要修复: ${auditResults.summary.needsFix}`);
  
  const percentage = auditResults.summary.totalFiles > 0
    ? ((auditResults.summary.correctFiles / auditResults.summary.totalFiles) * 100).toFixed(1)
    : 0;
  
  console.log(`\n  代码质量: ${percentage}%`);
  
  if (percentage >= 80) {
    log('green', '  状态: 良好 ✅');
  } else if (percentage >= 50) {
    log('yellow', '  状态: 需要改进 ⚠️');
  } else {
    log('red', '  状态: 亟需重构 ❌');
  }

  // 建议
  console.log('\n' + '='.repeat(80));
  log('cyan', '💡 修复建议');
  console.log('='.repeat(80) + '\n');
  
  const errors = auditResults.apis.concat(auditResults.components)
    .filter(r => r.issues.some(i => i.type === 'error'));
  
  const warnings = auditResults.apis.concat(auditResults.components)
    .filter(r => r.issues.some(i => i.type === 'warning'));

  if (errors.length > 0) {
    log('red', `  🔴 高优先级（${errors.length} 个文件）:`);
    errors.forEach(r => {
      console.log(`     - ${r.file}`);
    });
  }

  if (warnings.length > 0) {
    log('yellow', `\n  🟡 中优先级（${warnings.length} 个文件）:`);
    warnings.forEach(r => {
      console.log(`     - ${r.file}`);
    });
  }

  if (errors.length === 0 && warnings.length === 0) {
    log('green', '\n  ✅ 所有文件都符合规范！');
  }

  console.log('\n' + '='.repeat(80));
  log('cyan', '📖 参考文档');
  console.log('='.repeat(80) + '\n');
  console.log('  详细统一方案: docs/architecture/RFQ_SYSTEM_UNIFICATION.md');
  console.log('  数据迁移指南: docs/RFQ_ITEMS_MIGRATION.md');
  console.log('\n');
}

// 执行审计
console.log('\n🚀 开始审计 RFQ 系统...\n');

// 审计 API
scanDirectory(path.join(process.cwd(), 'app/api/rfqs'), 'api', ['.ts', '.tsx']);

// 审计前端组件
scanDirectory(path.join(process.cwd(), 'app/rfqs'), 'component', ['.tsx']);
scanDirectory(path.join(process.cwd(), 'components/rfq'), 'component', ['.tsx']);

// 打印结果
printResults();
