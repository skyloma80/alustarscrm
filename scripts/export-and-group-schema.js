#!/usr/bin/env node
/**
 * 一键：本地迁移 -> 导出干净建表语句 -> 按业务分组
 *
 * 依赖：
 * - 已安装并运行本地 Supabase（Docker）
 * - 已安装 pg_dump（通常随 Postgres 客户端安装）
 * - 可选：supabase CLI（用于 reset，可关闭）
 *
 * 默认假设本地 Supabase 连接：
 *   host=127.0.0.1, port=54322, db=postgres, user=postgres, password=postgres
 * 可通过环境变量覆盖：DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD
 */

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT, 'supabase', 'schema_groups');

const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = process.env.DB_PORT || '54322';
const DB_NAME = process.env.DB_NAME || 'postgres';
const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || 'postgres';

// 是否在导出前执行 supabase db reset
const DO_RESET = (process.env.DO_RESET || 'true').toLowerCase() === 'true';

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function checkBinary(cmd) {
  const res = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`找不到命令: ${cmd}。请先安装并将其加入 PATH。`);
  }
}

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    stdio: 'inherit',
    env: { ...process.env, PGPASSWORD: DB_PASSWORD },
    ...opts,
  });
  if (res.status !== 0) {
    throw new Error(`命令执行失败: ${cmd} ${args.join(' ')}`);
  }
}

function dumpGroupPgDump({ filename, schemas = [], tables = [] }) {
  const outFile = path.join(OUTPUT_DIR, filename);
  const args = [
    '-h', DB_HOST,
    '-p', DB_PORT,
    '-U', DB_USER,
    '-d', DB_NAME,
    '--schema-only',
    '--no-owner',
    '--no-privileges',
  ];

  for (const s of schemas) args.push('-n', s);
  for (const t of tables) args.push('-t', t);

  args.push('-f', outFile);

  console.log(`\n▶ 使用 pg_dump 导出: ${filename}`);
  run('pg_dump', args);
  console.log(`✅ 已生成: ${path.relative(ROOT, outFile)}`);
}

function dumpGroupSupabase({ filename, schemas = [], tables = [] }) {
  const outFile = path.join(OUTPUT_DIR, filename);
  const args = ['db', 'dump', '--schema-only', '-f', outFile];
  for (const s of schemas) args.push('--schema', s);
  for (const t of tables) args.push('--table', t);
  console.log(`\n▶ 使用 supabase db dump 导出: ${filename}`);
  run('supabase', args);
  console.log(`✅ 已生成: ${path.relative(ROOT, outFile)}`);
}

function main() {
  console.log('🧰 开始本地“迁移 -> 导出 -> 分组”流程');

  // 1) 前置检查
  checkBinary('pg_dump');
  if (DO_RESET) {
    try {
      checkBinary('supabase');
    } catch (e) {
      console.warn('⚠️ 未找到 supabase CLI，将跳过 reset 步骤。设置 DO_RESET=false 以移除该警告。');
    }
  }

  // 2) 可选：重置数据库并应用迁移
  if (DO_RESET) {
    console.log('\n♻️  重置本地数据库并应用迁移: supabase db reset --yes');
    try {
      run('supabase', ['db', 'reset', '--yes']);
    } catch (e) {
      console.warn('⚠️ reset 失败，继续进行导出（请确保本地数据库已处于最新迁移状态）。原因:', e.message);
    }
  }

  // 3) 创建输出目录
  ensureDir(OUTPUT_DIR);

  // 4) 导出分组
  const useSupabase = (() => {
    const res = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['supabase'], { encoding: 'utf8' });
    // 允许通过环境变量强制选择
    if (process.env.USE_SUPABASE_DUMP) return process.env.USE_SUPABASE_DUMP.toLowerCase() === 'true';
    return res.status === 0; // 存在 supabase CLI 则优先使用
  })();

  const dumpGroup = useSupabase ? dumpGroupSupabase : dumpGroupPgDump;

  // 4.0 额外导出一份完整 clean_schema.sql（仅 public，可改为包含多个 schema）
  const cleanAll = path.join(ROOT, 'supabase', 'clean_schema.sql');
  ensureDir(path.dirname(cleanAll));
  if (useSupabase) {
    console.log('\n▶ 生成整体 clean_schema.sql (supabase db dump)');
    run('supabase', ['db', 'dump', '--schema-only', '--schema', 'public', '-f', cleanAll]);
  } else {
    console.log('\n▶ 生成整体 clean_schema.sql (pg_dump)');
    run('pg_dump', ['-h', DB_HOST, '-p', DB_PORT, '-U', DB_USER, '-d', DB_NAME, '--schema-only', '--no-owner', '--no-privileges', '-n', 'public', '-f', cleanAll]);
  }

  // 4.1 基础/认证/扩展（按 schema）
  dumpGroup({ filename: '01_base_auth_extensions.sql', schemas: ['auth', 'storage', 'extensions'] });

  // 4.2 业务配置类（按表前缀，位于 public）
  dumpGroup({
    filename: '02_business_config.sql',
    schemas: ['public'],
    tables: [
      'public.config_%',
      'public.trade_%',
      'public.ports',
      'public.incoterms',
      'public.shipping_methods',
      'public.payment_terms',
      'public.units_of_measurement',
      'public.container_types',
      'public.shipping_lines',
      'public.customs_documents',
      'public.packing_types',
      'public.certifications',
      'public.insurance_types',
    ],
  });

  // 4.3 客户/供应商
  dumpGroup({
    filename: '03_customers_suppliers.sql',
    schemas: ['public'],
    tables: [
      'public.customers',
      'public.customer_contacts',
      'public.suppliers',
      'public.supplier_contacts',
      'public.supplier_products',
      'public.supplier_notes',
    ],
  });

  // 4.4 产品/项目
  dumpGroup({
    filename: '04_products_projects.sql',
    schemas: ['public'],
    tables: [
      'public.products%',
      'public.product_%',
      'public.projects%',
      'public.project_%',
      'public.documents%',
    ],
  });

  // 4.5 RFQ/报价/采购
  dumpGroup({
    filename: '05_rfq_quotation_purchase.sql',
    schemas: ['public'],
    tables: [
      'public.rfq%',
      'public.quotation%',
      'public.purchase_order%',
    ],
  });

  // 4.6 AI/文档处理
  dumpGroup({
    filename: '06_ai_and_documents.sql',
    schemas: ['public'],
    tables: [
      'public.ai_%',
      'public.document_%',
      'public.files%',
    ],
  });

  // 4.7 兜底：public 其余对象（可选，便于发现遗漏）
  dumpGroup({ filename: '99_public_remaining.sql', schemas: ['public'] });

  console.log('\n🎉 完成! 输出目录:', path.relative(ROOT, OUTPUT_DIR));
  console.log('提示: 如果某个分组包含了不需要的对象，可以在脚本中调整 tables 列表或删除 99_public_remaining 中的重复定义。');
}

main();
