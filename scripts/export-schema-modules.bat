@echo off
chcp 65001 >nul
echo ========================================
echo 按模块分组导出 Schema
echo ========================================
echo.

set DB_URL=postgresql://postgres:postgres@127.0.0.1:54422/postgres
set OUTPUT_DIR=supabase\schema_modules

mkdir %OUTPUT_DIR% 2>nul

echo 📦 导出模块 1: 核心业务表...
pg_dump "%DB_URL%" --no-owner --no-privileges --schema=public ^
  --table=public.customers --table=public.customer_contacts ^
  --table=public.suppliers --table=public.supplier_contacts --table=public.supplier_bank_accounts ^
  --table=public.products --table=public.product_categories --table=public.products_projects ^
  --table=public.projects > %OUTPUT_DIR%\01_core_business.sql

echo ✅ 01_core_business.sql
echo.

echo 📦 导出模块 2: RFQ 询价报价...
pg_dump "%DB_URL%" --no-owner --no-privileges --schema=public ^
  --table=public.rfqs --table=public.rfq_items --table=public.rfq_suppliers ^
  --table=public.rfq_quotations --table=public.rfq_quotation_items ^
  --table=public.quotation_ai_insights --table=public.rfq_product_selections > %OUTPUT_DIR%\02_rfq_quotations.sql

echo ✅ 02_rfq_quotations.sql
echo.

echo 📦 导出模块 3: 采购和销售订单...
pg_dump "%DB_URL%" --no-owner --no-privileges --schema=public ^
  --table=public.purchase_orders --table=public.purchase_order_items ^
  --table=public.sales_orders --table=public.sales_order_items > %OUTPUT_DIR%\03_orders.sql

echo ✅ 03_orders.sql
echo.

echo 📦 导出模块 4: AI Agents...
pg_dump "%DB_URL%" --no-owner --no-privileges --schema=public ^
  --table=public.ai_agents --table=public.agent_prompts ^
  --table=public.agent_executions --table=public.agent_use_cases > %OUTPUT_DIR%\04_ai_agents.sql

echo ✅ 04_ai_agents.sql
echo.

echo 📦 导出模块 5: 配置表...
pg_dump "%DB_URL%" --no-owner --no-privileges --schema=public ^
  --table=public.ports --table=public.incoterms --table=public.payment_terms ^
  --table=public.shipping_methods --table=public.certifications ^
  --table=public.container_types --table=public.user_settings ^
  --table=public.audit_logs > %OUTPUT_DIR%\05_config.sql

echo ✅ 05_config.sql
echo.

echo 📦 导出模块 6: 服务商...
pg_dump "%DB_URL%" --no-owner --no-privileges --schema=public ^
  --table=public.logistics_providers --table=public.freight_forwarders ^
  --table=public.customs_brokers --table=public.inspection_agencies ^
  --table=public.insurance_companies --table=public.service_inquiry_records > %OUTPUT_DIR%\06_services.sql

echo ✅ 06_services.sql
echo.

echo ========================================
echo ✅ 导出完成!
echo ========================================
echo.
echo 📁 输出目录: %OUTPUT_DIR%
echo.
pause
