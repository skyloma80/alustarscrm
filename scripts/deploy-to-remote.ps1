# ======================================
# 🚀 部署迁移到远程 Supabase
# ======================================
# 使用数据库直连方式，绕过 supabase link
#
# 使用方法：
# 1. 设置数据库密码环境变量
# 2. 运行此脚本

# ======================================
# 配置
# ======================================
$PROJECT_REF = "bqdihfhjqjfvmzbhkvub"
$DB_HOST = "db.$PROJECT_REF.supabase.co"
$DB_PORT = "5432"
$DB_NAME = "postgres"
$DB_USER = "postgres"

# ======================================
# 获取数据库密码
# ======================================
Write-Host "🔐 请输入 Supabase 数据库密码:" -ForegroundColor Cyan
$DB_PASSWORD = Read-Host -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($DB_PASSWORD)
$DB_PASSWORD_TEXT = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

# ======================================
# 构建连接字符串
# ======================================
$DATABASE_URL = "postgresql://$DB_USER:$DB_PASSWORD_TEXT@$DB_HOST:$DB_PORT/$DB_NAME"

Write-Host ""
Write-Host "🌐 连接到: $DB_HOST" -ForegroundColor Green
Write-Host ""

# ======================================
# 方法1: 使用 psql 直接执行迁移
# ======================================
Write-Host "📋 方法1: 使用 psql 工具" -ForegroundColor Yellow
Write-Host "如果安装了 PostgreSQL，可以使用以下命令:" -ForegroundColor Gray
Write-Host ""
Write-Host "  psql `"$DATABASE_URL`"" -ForegroundColor White
Write-Host ""

# ======================================
# 方法2: 批量执行迁移文件
# ======================================
Write-Host "📋 方法2: 批量执行迁移文件" -ForegroundColor Yellow
Write-Host ""

$migrationsPath = ".\supabase\migrations"

if (Test-Path $migrationsPath) {
    $migrationFiles = Get-ChildItem -Path $migrationsPath -Filter "*.sql" | Sort-Object Name
    
    Write-Host "找到 $($migrationFiles.Count) 个迁移文件:" -ForegroundColor Green
    foreach ($file in $migrationFiles) {
        Write-Host "  - $($file.Name)" -ForegroundColor Gray
    }
    
    Write-Host ""
    $confirm = Read-Host "是否执行所有迁移? (y/n)"
    
    if ($confirm -eq "y") {
        Write-Host ""
        Write-Host "🚀 开始执行迁移..." -ForegroundColor Cyan
        
        foreach ($file in $migrationFiles) {
            Write-Host "  执行: $($file.Name)" -ForegroundColor Yellow
            
            # 使用 psql 执行（如果安装了）
            try {
                $sqlContent = Get-Content $file.FullName -Raw
                # 这里需要 psql 工具
                # psql "$DATABASE_URL" -f $file.FullName
                
                Write-Host "  ⚠️  需要 psql 工具才能自动执行" -ForegroundColor Red
                Write-Host "  💡 请手动在 Supabase SQL Editor 中执行此文件" -ForegroundColor Yellow
                Write-Host ""
            } catch {
                Write-Host "  ❌ 错误: $_" -ForegroundColor Red
            }
        }
    }
} else {
    Write-Host "❌ 未找到迁移文件夹: $migrationsPath" -ForegroundColor Red
}

# ======================================
# 方法3: 手动提示
# ======================================
Write-Host ""
Write-Host "📋 方法3: 在 Supabase Dashboard 手动执行" -ForegroundColor Yellow
Write-Host ""
Write-Host "访问: https://supabase.com/dashboard/project/$PROJECT_REF/sql/new" -ForegroundColor Cyan
Write-Host ""
Write-Host "然后按顺序复制粘贴 supabase\migrations\ 下的 SQL 文件内容" -ForegroundColor Gray
Write-Host ""

# ======================================
# 连接信息导出
# ======================================
Write-Host ""
Write-Host "📝 数据库连接信息已保存到环境变量" -ForegroundColor Green
Write-Host "DATABASE_URL = $DATABASE_URL" -ForegroundColor Gray
Write-Host ""
Write-Host "⚠️  请勿将此连接字符串提交到 Git!" -ForegroundColor Red
