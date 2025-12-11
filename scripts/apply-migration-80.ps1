# 应用 migration 80: 添加 terms_and_conditions 字段到 purchase_orders 表

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  应用 Migration 80" -ForegroundColor Cyan
Write-Host "  添加 terms_and_conditions 字段" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 读取 SQL 文件
$migrationPath = Join-Path $PSScriptRoot "..\supabase\migrations\80_add_terms_to_purchase_orders.sql"
$sql = Get-Content $migrationPath -Raw

Write-Host "📄 SQL 内容:" -ForegroundColor Yellow
Write-Host $sql -ForegroundColor Gray
Write-Host ""

# 检查是否有 psql
$psqlAvailable = Get-Command psql -ErrorAction SilentlyContinue

if ($psqlAvailable) {
    Write-Host "✅ 检测到 psql，使用 psql 执行..." -ForegroundColor Green
    Write-Host ""
    
    # 从 .env.local 读取配置
    $envPath = Join-Path $PSScriptRoot "..\.env.local"
    if (Test-Path $envPath) {
        Get-Content $envPath | ForEach-Object {
            if ($_ -match '^NEXT_PUBLIC_SUPABASE_URL=(.+)$') {
                $supabaseUrl = $Matches[1]
            }
        }
        
        if ($supabaseUrl) {
            # 从 URL 提取 project ref
            if ($supabaseUrl -match 'https://(.+)\.supabase\.co') {
                $projectRef = $Matches[1]
                
                Write-Host "项目 ID: $projectRef" -ForegroundColor Yellow
                Write-Host ""
                Write-Host "请输入数据库密码:" -ForegroundColor Yellow
                $securePassword = Read-Host -AsSecureString
                $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
                $password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
                
                if ([string]::IsNullOrWhiteSpace($password)) {
                    Write-Host "❌ 错误: 密码不能为空" -ForegroundColor Red
                    exit 1
                }
                
                # 构建连接字符串
                $connString = "postgresql://postgres:$password@db.$projectRef.supabase.co:5432/postgres"
                
                # 执行 SQL
                Write-Host "🚀 执行 migration..." -ForegroundColor Yellow
                $sql | psql $connString
                
                if ($LASTEXITCODE -eq 0) {
                    Write-Host ""
                    Write-Host "✅ Migration 应用成功!" -ForegroundColor Green
                } else {
                    Write-Host ""
                    Write-Host "❌ Migration 应用失败!" -ForegroundColor Red
                    exit 1
                }
            }
        }
    }
} else {
    Write-Host "⚠️  未检测到 psql" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "请选择以下方式之一:" -ForegroundColor Yellow
    Write-Host "1. 安装 PostgreSQL 客户端工具 (包含 psql)" -ForegroundColor White
    Write-Host "2. 在 Supabase 仪表板中手动执行 SQL:" -ForegroundColor White
    Write-Host "   https://supabase.com/dashboard/project/_/sql/new" -ForegroundColor Gray
    Write-Host ""
    Write-Host "SQL 内容已保存在:" -ForegroundColor White
    Write-Host $migrationPath -ForegroundColor Gray
}

Write-Host ""
Write-Host "按任意键退出..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
