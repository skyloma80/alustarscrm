# 清理 Supabase 所有缓存和临时文件

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "清理 Supabase 缓存" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. 停止 Supabase
Write-Host "📍 步骤 1/5: 停止 Supabase..." -ForegroundColor Yellow
supabase stop 2>&1 | Out-Null
Write-Host "✅ 已停止" -ForegroundColor Green
Write-Host ""

# 2. 清理项目临时文件
Write-Host "📍 步骤 2/5: 清理项目临时文件..." -ForegroundColor Yellow
$paths = @(
    "supabase\.temp",
    "supabase\.branches",
    ".supabase"
)

foreach ($path in $paths) {
    if (Test-Path $path) {
        Remove-Item -Path $path -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "  ✅ 删除: $path" -ForegroundColor Green
    } else {
        Write-Host "  ⏭️  跳过: $path (不存在)" -ForegroundColor Gray
    }
}
Write-Host ""

# 3. 清理用户配置
Write-Host "📍 步骤 3/5: 清理用户配置..." -ForegroundColor Yellow
$userConfigPaths = @(
    "$env:USERPROFILE\.supabase",
    "$env:LOCALAPPDATA\supabase",
    "$env:APPDATA\supabase"
)

foreach ($path in $userConfigPaths) {
    if (Test-Path $path) {
        Remove-Item -Path $path -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "  ✅ 删除: $path" -ForegroundColor Green
    } else {
        Write-Host "  ⏭️  跳过: $path (不存在)" -ForegroundColor Gray
    }
}
Write-Host ""

# 4. 清理 Docker 资源（如果 Docker 正在运行）
Write-Host "📍 步骤 4/5: 清理 Docker 资源..." -ForegroundColor Yellow
try {
    docker info 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  🐳 Docker 正在运行" -ForegroundColor Cyan
        
        # 停止所有 Supabase 容器
        $containers = docker ps -a --filter "name=supabase" --format "{{.Names}}"
        if ($containers) {
            Write-Host "  🛑 停止 Supabase 容器..." -ForegroundColor Yellow
            docker stop $containers 2>&1 | Out-Null
            docker rm $containers 2>&1 | Out-Null
            Write-Host "  ✅ 已删除容器" -ForegroundColor Green
        }
        
        # 删除 Supabase 卷
        $volumes = docker volume ls --filter "name=supabase" --format "{{.Name}}"
        if ($volumes) {
            Write-Host "  🗑️  删除 Supabase 卷..." -ForegroundColor Yellow
            docker volume rm $volumes -f 2>&1 | Out-Null
            Write-Host "  ✅ 已删除卷" -ForegroundColor Green
        }
        
        # 删除 Supabase 网络
        $networks = docker network ls --filter "name=supabase" --format "{{.Name}}"
        if ($networks) {
            Write-Host "  🌐 删除 Supabase 网络..." -ForegroundColor Yellow
            docker network rm $networks 2>&1 | Out-Null
            Write-Host "  ✅ 已删除网络" -ForegroundColor Green
        }
        
        # 清理未使用的镜像
        Write-Host "  🧹 清理未使用的镜像..." -ForegroundColor Yellow
        docker image prune -a -f 2>&1 | Out-Null
        Write-Host "  ✅ 已清理" -ForegroundColor Green
        
    } else {
        Write-Host "  ⚠️  Docker Desktop 未运行" -ForegroundColor Yellow
        Write-Host "  💡 启动 Docker 后可以清理 Docker 资源" -ForegroundColor Gray
    }
} catch {
    Write-Host "  ⚠️  无法访问 Docker" -ForegroundColor Yellow
}
Write-Host ""

# 5. 重新初始化
Write-Host "📍 步骤 5/5: 重新初始化配置..." -ForegroundColor Yellow
Write-Host "  🔄 运行 supabase init..." -ForegroundColor Cyan
# supabase init 不会覆盖已存在的 config.toml
# 只会创建缺失的目录结构
supabase init 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✅ 初始化成功" -ForegroundColor Green
} else {
    Write-Host "  ℹ️  已初始化（配置文件已存在）" -ForegroundColor Cyan
}
Write-Host ""

# 完成
Write-Host "========================================" -ForegroundColor Green
Write-Host "✅ 清理完成!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "🔄 下一步：" -ForegroundColor Yellow
Write-Host ""
Write-Host "  1. 确保 Docker Desktop 正在运行" -ForegroundColor White
Write-Host "  2. 运行: supabase start" -ForegroundColor White
Write-Host ""
Write-Host "💡 如果仍然失败，建议升级 Supabase CLI:" -ForegroundColor Yellow
Write-Host "   scoop bucket add supabase https://github.com/supabase/scoop-bucket.git" -ForegroundColor Gray
Write-Host "   scoop install supabase" -ForegroundColor Gray
Write-Host ""

pause
