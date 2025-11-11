# =====================================================
# 完整修复脚本
# 一键解决所有问题：Docker 容器冲突 + Migration 版本冲突
# =====================================================

Write-Host ""
Write-Host "🚀 WedoCRM 数据库完整修复脚本" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# 检查是否在正确的目录
if (-not (Test-Path "supabase\migrations")) {
    Write-Host "❌ 错误: 请在项目根目录运行此脚本" -ForegroundColor Red
    exit 1
}

# ==================== 第一步：清理 Docker 容器 ====================
Write-Host "📦 第一步: 清理 Docker 容器" -ForegroundColor Yellow
Write-Host ""

$containers = docker ps -aq --filter "name=supabase"
if ($containers) {
    Write-Host "   发现以下 Supabase 容器:" -ForegroundColor Gray
    docker ps -a --filter "name=supabase" --format "table {{.Names}}\t{{.Status}}"
    Write-Host ""
    
    $confirm = Read-Host "   是否删除这些容器? (y/n)"
    if ($confirm -eq 'y' -or $confirm -eq 'Y') {
        Write-Host "   正在删除容器..." -ForegroundColor Gray
        docker rm -f $containers
        Write-Host "   ✅ 容器已删除" -ForegroundColor Green
    } else {
        Write-Host "   ⚠ 跳过容器清理" -ForegroundColor Yellow
    }
} else {
    Write-Host "   ✓ 没有需要清理的容器" -ForegroundColor Green
}

Write-Host ""

# ==================== 第二步：修复 Migration 版本号 ====================
Write-Host "📝 第二步: 修复 Migration 版本号" -ForegroundColor Yellow
Write-Host ""

$migrationsPath = "supabase\migrations"

Write-Host "   当前 Migration 文件:" -ForegroundColor Gray
Get-ChildItem $migrationsPath -Filter "*.sql" | Sort-Object Name | ForEach-Object {
    Write-Host "      - $($_.Name)" -ForegroundColor DarkGray
}
Write-Host ""

# 检查是否有版本冲突
$versions = Get-ChildItem $migrationsPath -Filter "*.sql" | ForEach-Object {
    if ($_.Name -match '^(\d+)') {
        $matches[1]
    }
}
$duplicates = $versions | Group-Object | Where-Object { $_.Count -gt 1 }

if ($duplicates) {
    Write-Host "   ⚠ 发现版本冲突:" -ForegroundColor Red
    $duplicates | ForEach-Object {
        Write-Host "      版本 $($_.Name) 有 $($_.Count) 个文件" -ForegroundColor Red
    }
    Write-Host ""
    
    $confirm = Read-Host "   是否自动修复版本号? (y/n)"
    if ($confirm -eq 'y' -or $confirm -eq 'Y') {
        # 重命名映射
        $renameMap = @{
            "003_update_documents_bucket_mime_types.sql" = "004_update_documents_bucket_mime_types.sql"
            "004_add_audit_log.sql" = "005_add_audit_log.sql"
            "004_ensure_storage_buckets.sql" = "006_ensure_storage_buckets.sql"
            "005_add_additional_mime_types.sql" = "007_add_additional_mime_types.sql"
            "006_allow_all_file_types.sql" = "008_allow_all_file_types.sql"
            "007_permissive_file_types.sql" = "009_permissive_file_types.sql"
            "008_add_supplier_details.sql" = "010_add_supplier_details.sql"
        }
        
        # 从后往前重命名，避免冲突
        $renameMap.GetEnumerator() | Sort-Object Key -Descending | ForEach-Object {
            $oldPath = Join-Path $migrationsPath $_.Key
            $newPath = Join-Path $migrationsPath $_.Value
            
            if (Test-Path $oldPath) {
                try {
                    Rename-Item -Path $oldPath -NewName $_.Value -ErrorAction Stop
                    Write-Host "      ✓ $($_.Key) → $($_.Value)" -ForegroundColor Green
                } catch {
                    Write-Host "      ✗ 失败: $($_.Key) - $($_.Exception.Message)" -ForegroundColor Red
                }
            }
        }
        
        Write-Host ""
        Write-Host "   ✅ 版本号修复完成" -ForegroundColor Green
    } else {
        Write-Host "   ⚠ 跳过版本号修复" -ForegroundColor Yellow
    }
} else {
    Write-Host "   ✓ 没有版本冲突" -ForegroundColor Green
}

Write-Host ""

# ==================== 第三步：重新启动 Supabase ====================
Write-Host "🔄 第三步: 重新启动 Supabase" -ForegroundColor Yellow
Write-Host ""

$confirm = Read-Host "   是否启动 Supabase? (y/n)"
if ($confirm -eq 'y' -or $confirm -eq 'Y') {
    Write-Host "   正在启动..." -ForegroundColor Gray
    supabase start
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "   ✅ Supabase 启动成功" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "   ❌ Supabase 启动失败" -ForegroundColor Red
        Write-Host "   请检查错误信息并手动修复" -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "   ⚠ 跳过启动" -ForegroundColor Yellow
}

Write-Host ""

# ==================== 第四步：重置数据库 ====================
Write-Host "🗄️ 第四步: 重置数据库" -ForegroundColor Yellow
Write-Host ""

$confirm = Read-Host "   是否重置数据库? (y/n)"
if ($confirm -eq 'y' -or $confirm -eq 'Y') {
    Write-Host "   正在重置..." -ForegroundColor Gray
    supabase db reset --yes
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "   ✅ 数据库重置成功" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "   ❌ 数据库重置失败" -ForegroundColor Red
        Write-Host "   请检查错误信息" -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "   ⚠ 跳过数据库重置" -ForegroundColor Yellow
}

Write-Host ""

# ==================== 第五步：导入种子数据 ====================
Write-Host "🌱 第五步: 导入种子数据 (可选)" -ForegroundColor Yellow
Write-Host ""

$confirm = Read-Host "   是否导入种子数据? (y/n)"
if ($confirm -eq 'y' -or $confirm -eq 'Y') {
    $dbUrl = "postgresql://postgres:postgres@localhost:54322/postgres"
    
    Write-Host "   导入配置数据..." -ForegroundColor Gray
    Get-Content "supabase\seeds\config_data.sql" | psql $dbUrl
    
    Write-Host "   导入供应商数据..." -ForegroundColor Gray
    Get-Content "supabase\seeds\suppliers_data.sql" | psql $dbUrl
    
    Write-Host "   导入客户数据..." -ForegroundColor Gray
    Get-Content "supabase\seeds\customers_data.sql" | psql $dbUrl
    
    Write-Host ""
    Write-Host "   ✅ 种子数据导入完成" -ForegroundColor Green
} else {
    Write-Host "   ⚠ 跳过种子数据导入" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
Write-Host "✅ 所有修复步骤已完成!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 验证步骤:" -ForegroundColor Cyan
Write-Host "   1. 访问: http://localhost:54323 (Supabase Studio)" -ForegroundColor White
Write-Host "   2. 检查 migrations 是否都已应用" -ForegroundColor White
Write-Host "   3. 检查种子数据是否正确导入" -ForegroundColor White
Write-Host ""
Write-Host "🎉 数据库已准备就绪!" -ForegroundColor Green
Write-Host ""
