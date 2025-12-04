@echo off
echo ==========================================
echo 重新运行种子文件（不重置数据库）
echo ==========================================
echo.

REM 获取数据库连接信息
FOR /F "tokens=*" %%i IN ('supabase status --output json') DO SET STATUS=%%i

REM 使用 psql 执行种子文件
echo [1/9] 执行 00_user.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/00_user.sql

echo [2/9] 执行 01_config_data.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/01_config_data.sql

echo [3/9] 执行 02_suppliers_data.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/02_suppliers_data.sql

echo [4/9] 执行 03_customers_data.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/03_customers_data.sql

echo [5/9] 执行 04_products_data.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/04_products_data.sql

echo [6/9] 执行 06_projects_data.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/06_projects_data.sql

echo [7/9] 执行 07_rfq_sample_data.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/07_rfq_sample_data.sql

echo [8/9] 执行 10_service_providers_data.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/10_service_providers_data.sql

echo [9/9] 执行 11_user_config.sql...
docker exec supabase_db_alustarscrm psql -U postgres -d postgres -f /tmp/seeds/11_user_config.sql

echo.
echo ==========================================
echo 种子文件执行完成！
echo ==========================================
pause
