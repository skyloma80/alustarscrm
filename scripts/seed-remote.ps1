# 执行种子数据到远程 Supabase
# 需要先获取数据库连接字符串

# 从 Supabase Dashboard 获取连接字符串：
# https://supabase.com/dashboard/project/bqdihfhjqjfvmzbhkvub/settings/database

# 格式：postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres

# ⚠️ 请替换为你的实际连接字符串
$DB_URL = "postgresql://postgres:YOUR_PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres"

Write-Host "🌱 开始执行种子数据..." -ForegroundColor Green

# 执行核心配置
Write-Host "`n1️⃣ 执行系统配置..." -ForegroundColor Cyan
psql $DB_URL -f supabase/seeds/01_config_data.sql

Write-Host "`n2️⃣ 执行用户配置（SMTP、AI）..." -ForegroundColor Cyan
psql $DB_URL -f supabase/seeds/11_user_config.sql

Write-Host "`n3️⃣ 执行应用配置..." -ForegroundColor Cyan
psql $DB_URL -f supabase/seeds/12_app_config.sql

# 可选：执行示例数据
# Write-Host "`n4️⃣ 执行示例数据..." -ForegroundColor Yellow
# psql $DB_URL -f supabase/seeds/02_suppliers_data.sql
# psql $DB_URL -f supabase/seeds/03_customers_data.sql
# psql $DB_URL -f supabase/seeds/04_products_data.sql

Write-Host "`n✅ 种子数据执行完成！" -ForegroundColor Green
Write-Host "`n📊 验证配置..." -ForegroundColor Cyan

# 验证
psql $DB_URL -c "SELECT COUNT(*) as smtp_config FROM user_settings WHERE smtp_host IS NOT NULL;"
psql $DB_URL -c "SELECT COUNT(*) as ai_config FROM app_config WHERE config_key = 'ai_service_config';"
psql $DB_URL -c "SELECT COUNT(*) as incoterms FROM incoterms;"
