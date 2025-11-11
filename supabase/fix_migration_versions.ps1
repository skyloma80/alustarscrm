# =====================================================
# Migration 文件版本号修复脚本
# 解决版本号冲突问题
# =====================================================

Write-Host "🔧 开始修复 Migration 文件版本号..." -ForegroundColor Cyan
Write-Host ""

# 切换到 migrations 目录
$migrationsPath = Join-Path $PSScriptRoot "migrations"
Set-Location $migrationsPath

Write-Host "📁 当前目录: $migrationsPath" -ForegroundColor Yellow
Write-Host ""

# 显示当前文件列表
Write-Host "📋 当前 Migration 文件:" -ForegroundColor Green
Get-ChildItem -Filter "*.sql" | Sort-Object Name | ForEach-Object {
    Write-Host "   - $($_.Name)" -ForegroundColor Gray
}
Write-Host ""

# 询问确认
$confirm = Read-Host "是否继续重命名? (y/n)"
if ($confirm -ne 'y' -and $confirm -ne 'Y') {
    Write-Host "❌ 操作已取消" -ForegroundColor Red
    exit
}

Write-Host ""
Write-Host "🔄 开始重命名..." -ForegroundColor Cyan
Write-Host ""

# 重命名映射（从后往前，避免冲突）
$renameMap = @(
    @{Old = "011_fix_primary_contact_design.sql"; New = "011_fix_primary_contact_design.sql"}, # 保持不变
    @{Old = "008_add_supplier_details.sql"; New = "010_add_supplier_details.sql"},
    @{Old = "007_permissive_file_types.sql"; New = "009_permissive_file_types.sql"},
    @{Old = "006_allow_all_file_types.sql"; New = "008_allow_all_file_types.sql"},
    @{Old = "005_add_additional_mime_types.sql"; New = "007_add_additional_mime_types.sql"},
    @{Old = "004_ensure_storage_buckets.sql"; New = "006_ensure_storage_buckets.sql"},
    @{Old = "004_add_audit_log.sql"; New = "005_add_audit_log.sql"},
    @{Old = "003_update_documents_bucket_mime_types.sql"; New = "004_update_documents_bucket_mime_types.sql"}
)

# 执行重命名
foreach ($item in $renameMap) {
    $oldPath = Join-Path $migrationsPath $item.Old
    $newPath = Join-Path $migrationsPath $item.New
    
    if (Test-Path $oldPath) {
        if ($item.Old -eq $item.New) {
            Write-Host "   ✓ 保持: $($item.Old)" -ForegroundColor Green
        } else {
            try {
                Rename-Item -Path $oldPath -NewName $item.New -ErrorAction Stop
                Write-Host "   ✓ 重命名: $($item.Old) → $($item.New)" -ForegroundColor Green
            } catch {
                Write-Host "   ✗ 失败: $($item.Old) - $($_.Exception.Message)" -ForegroundColor Red
            }
        }
    } else {
        Write-Host "   ⚠ 跳过: $($item.Old) (文件不存在)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "📋 重命名后的文件列表:" -ForegroundColor Green
Get-ChildItem -Filter "*.sql" | Sort-Object Name | ForEach-Object {
    Write-Host "   - $($_.Name)" -ForegroundColor Gray
}

Write-Host ""
Write-Host "✅ Migration 文件版本号修复完成!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 下一步操作:" -ForegroundColor Cyan
Write-Host "   1. 清理 Docker 容器: docker rm -f `$(docker ps -aq --filter 'name=supabase')" -ForegroundColor White
Write-Host "   2. 启动 Supabase: supabase start" -ForegroundColor White
Write-Host "   3. 重置数据库: supabase db reset --yes" -ForegroundColor White
Write-Host ""

# 返回原目录
Set-Location $PSScriptRoot\..
