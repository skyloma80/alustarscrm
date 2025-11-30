/**
 * 迁移现有RFQ的items数据到rfq_items表
 * 使用方法: node scripts/migrate-rfq-items.js
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// 从环境变量读取Supabase配置
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ 错误: 请在 .env.local 中配置 NEXT_PUBLIC_SUPABASE_URL 和 SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function migrateRFQItems() {
  console.log('🚀 开始迁移RFQ items数据...\n');

  try {
    // 1. 读取迁移SQL文件
    const sqlPath = path.join(__dirname, '../supabase/migrations/36_migrate_existing_rfq_items.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('📄 执行迁移SQL...');
    
    // 2. 执行迁移SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
    
    if (error) {
      // 如果没有exec_sql函数，直接使用SQL执行
      console.log('⚠️ 使用备用方法执行SQL...');
      
      // 获取所有需要迁移的RFQ
      const { data: rfqs, error: rfqError } = await supabase
        .from('rfqs')
        .select('id, items, currency')
        .not('items', 'is', null);

      if (rfqError) throw rfqError;

      console.log(`📊 找到 ${rfqs.length} 个RFQ需要检查\n`);

      let migratedCount = 0;
      let itemsCount = 0;

      for (const rfq of rfqs) {
        if (!rfq.items || rfq.items.length === 0) continue;

        // 检查是否已有rfq_items记录
        const { data: existingItems } = await supabase
          .from('rfq_items')
          .select('id')
          .eq('rfq_id', rfq.id)
          .limit(1);

        if (existingItems && existingItems.length > 0) {
          console.log(`⏭️  跳过RFQ ${rfq.id} (已有rfq_items记录)`);
          continue;
        }

        // 迁移items
        const rfqItems = rfq.items.map((item, index) => ({
          rfq_id: rfq.id,
          product_id: item.product_id || null,
          product_name: item.product_name || '',
          product_name_cn: item.product_name_cn || null,
          description: item.description || null,
          sku: item.sku || null,
          part_number: item.part_number || null,
          quantity: item.quantity || 0,
          unit: item.unit || 'PCS',
          target_price: item.target_price || null,
          currency: item.currency || rfq.currency || 'USD',
          required_specs: item.required_specs || null,
          sort_order: index,
          remarks: item.remarks || null,
        }));

        const { error: insertError } = await supabase
          .from('rfq_items')
          .insert(rfqItems);

        if (insertError) {
          console.error(`❌ 迁移RFQ ${rfq.id} 失败:`, insertError.message);
        } else {
          console.log(`✅ 已迁移RFQ ${rfq.id} 的 ${rfqItems.length} 个产品项`);
          migratedCount++;
          itemsCount += rfqItems.length;
        }
      }

      console.log('\n=== 迁移统计 ===');
      console.log(`✅ 成功迁移 ${migratedCount} 个RFQ`);
      console.log(`✅ 总共迁移 ${itemsCount} 个产品项`);
    } else {
      console.log('✅ SQL执行成功');
      console.log(data);
    }

    // 3. 验证迁移结果
    const { count: rfqItemsCount } = await supabase
      .from('rfq_items')
      .select('*', { count: 'exact', head: true });

    console.log(`\n📊 当前rfq_items表中共有 ${rfqItemsCount} 条记录`);
    console.log('\n✅ 迁移完成！');
    console.log('💡 提示: 刷新浏览器页面即可看到SKU和Part Number');

  } catch (error) {
    console.error('\n❌ 迁移失败:', error.message);
    console.error(error);
    process.exit(1);
  }
}

// 执行迁移
migrateRFQItems();
