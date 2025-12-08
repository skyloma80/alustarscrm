# 手动执行种子数据脚本
# 用法：.\scripts\run-seeds-manually.ps1

$ErrorActionPreference = "Stop"

Write-Host "=== 手动执行种子数据 ===" -ForegroundColor Green

# 获取 Supabase 数据库连接信息
$DB_URL = "postgresql://postgres:postgres@127.0.0.1:54422/postgres"

# 按顺序执行种子文件
$seedFiles = @(
    "supabase\seeds\00_user.sql",
    "supabase\seeds\01_config_data.sql",
    "supabase\seeds\02_suppliers_data.sql",
    "supabase\seeds\03_customer_data.sql",
    "supabase\seeds\04_product_data.sql",
    "supabase\seeds\05_project_data.sql",
    "supabase\seeds\06_rfq_data.sql",
    "supabase\seeds\07_rfq_quotations_data.sql",
    "supabase\seeds\08_quotation_data.sql",
    "supabase\seeds\09_order_data.sql",
    "supabase\seeds\10_purchase_order_data.sql",
    "supabase\seeds\11_shipment_data.sql",
    "supabase\seeds\12_app_config.sql"
)

foreach ($file in $seedFiles) {
    if (Test-Path $file) {
        Write-Host "执行: $file" -ForegroundColor Cyan
        psql $DB_URL -f $file
        if ($LASTEXITCODE -ne 0) {
            Write-Host "错误: $file 执行失败" -ForegroundColor Red
            exit 1
        }
    } else {
        Write-Host "跳过: $file (文件不存在)" -ForegroundColor Yellow
    }
}

Write-Host "`n=== 种子数据执行完成 ===" -ForegroundColor Green
