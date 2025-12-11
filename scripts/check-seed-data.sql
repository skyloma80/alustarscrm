-- =============================================
-- 🔍 检查种子数据是否已加载
-- =============================================
-- 在 Supabase Studio SQL Editor 中运行此脚本

-- 1. 检查用户配置（11_user_config.sql）
SELECT 
  '✅ SMTP 配置' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM user_settings
WHERE smtp_host IS NOT NULL;

-- 2. 检查 AI 配置（12_app_config.sql）
SELECT 
  '✅ AI 配置' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM app_config
WHERE config_key = 'ai_service_config';

-- 3. 检查客户数据（03_customers_data.sql）
SELECT 
  '✅ 客户数据' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM customers;

-- 4. 检查供应商数据（02_suppliers_data.sql）
SELECT 
  '✅ 供应商数据' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM suppliers;

-- 5. 检查产品数据（04_products_data.sql）
SELECT 
  '✅ 产品数据' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM products;

-- 6. 检查项目数据（06_projects_data.sql）
SELECT 
  '✅ 项目数据' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM projects;

-- 7. 检查配置数据（01_config_data.sql）
SELECT 
  '✅ 系统配置' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM app_config
WHERE config_key IN ('incoterms', 'payment_terms', 'shipping_terms');

-- 8. 检查 Incoterm 配置
SELECT 
  '✅ Incoterm' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM incoterms;

-- 9. 检查付款条款
SELECT 
  '✅ 付款条款' as check_item,
  CASE WHEN COUNT(*) > 0 THEN '已加载' ELSE '❌ 未加载' END as status,
  COUNT(*) as count
FROM payment_terms;

-- 10. 汇总统计
SELECT 
  '📊 数据汇总' as summary,
  (SELECT COUNT(*) FROM customers) as customers,
  (SELECT COUNT(*) FROM suppliers) as suppliers,
  (SELECT COUNT(*) FROM products) as products,
  (SELECT COUNT(*) FROM projects) as projects,
  (SELECT COUNT(*) FROM rfqs) as rfqs,
  (SELECT COUNT(*) FROM quotations) as quotations,
  (SELECT COUNT(*) FROM orders) as orders;
