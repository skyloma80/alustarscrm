# ============================================
# 使用 pg_dump 导出干净的数据库结构
# ============================================

Write-Host "📊 开始从 PostgreSQL 导出数据库结构...`n" -ForegroundColor Cyan

# 数据库连接信息
$DbHost = "aws-0-ap-southeast-1.pooler.supabase.com"
$DbPort = "6543"
$DbName = "postgres"
$DbUser = "postgres.cdsxsfrlvdmtwzfplsxy"
$DbPassword = "Wedo@2024"

# 输出文件
$OutputFile = "supabase\clean_schema_exported.sql"

# 检查 pg_dump 是否存在
$pgDumpPath = Get-Command pg_dump -ErrorAction SilentlyContinue

if (-not $pgDumpPath) {
    Write-Host "❌ 错误: 找不到 pg_dump 命令`n" -ForegroundColor Red
    Write-Host "请安装 PostgreSQL 客户端工具:" -ForegroundColor Yellow
    Write-Host "1. 访问: https://www.postgresql.org/download/windows/"
    Write-Host "2. 下载并安装 PostgreSQL"
    Write-Host "3. 将 PostgreSQL\bin 添加到系统 PATH`n"
    Write-Host "或者使用 Supabase Dashboard 手动导出`n"
    Read-Host "按任意键退出"
    exit 1
}

Write-Host "✅ 找到 pg_dump 工具`n" -ForegroundColor Green

# 设置密码环境变量
$env:PGPASSWORD = $DbPassword

try {
    Write-Host "🔄 正在导出数据库结构..." -ForegroundColor Cyan
    
    # 执行导出（仅导出结构，不导出数据）
    $pgDumpArgs = @(
        "-h", $DbHost,
        "-p", $DbPort,
        "-U", $DbUser,
        "-d", $DbName,
        "--schema=public",
        "--schema-only",
        "--no-owner",
        "--no-privileges",
        "--no-comments",
        "--clean",
        "--if-exists",
        "-f", $OutputFile
    )
    
    & pg_dump $pgDumpArgs
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n✅ 导出成功！" -ForegroundColor Green
        Write-Host "📁 文件位置: $OutputFile"
        
        if (Test-Path $OutputFile) {
            $fileSize = (Get-Item $OutputFile).Length
            Write-Host "📊 文件大小: $([Math]::Round($fileSize/1KB, 2)) KB"
        }
        
        Write-Host "`n💡 导出的是纯净的建表 SQL，可以直接用于初始化数据库" -ForegroundColor Cyan
    } else {
        Write-Host "`n❌ 导出失败，错误代码: $LASTEXITCODE" -ForegroundColor Red
        Write-Host "`n可能的原因:" -ForegroundColor Yellow
        Write-Host "1. 网络连接问题"
        Write-Host "2. 数据库密码错误"  
        Write-Host "3. 防火墙阻止连接"
    }
    
} catch {
    Write-Host "`n❌ 执行出错: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    # 清除密码环境变量
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
}

Write-Host "`n"
Read-Host "按任意键退出"
