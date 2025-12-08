# Cloudflared 配置恢复脚本
# 用途: 从备份恢复 cloudflared 配置文件

param(
    [Parameter(Mandatory=$false)]
    [string]$BackupPath
)

$targetDir = "$env:USERPROFILE\.cloudflared"

Write-Host "`n🔄 Cloudflared 配置恢复工具" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

# 如果没有指定备份路径，让用户选择
if (-not $BackupPath) {
    $backupRootDir = "D:\AlustarsCRM\backups\cloudflared"
    
    if (Test-Path $backupRootDir) {
        $backups = Get-ChildItem -Path $backupRootDir -Directory | Sort-Object Name -Descending
        
        if ($backups.Count -eq 0) {
            Write-Host "❌ 未找到任何备份" -ForegroundColor Red
            Write-Host "请手动指定备份路径，或先运行备份脚本" -ForegroundColor Yellow
            exit
        }
        
        Write-Host "📦 找到以下备份:" -ForegroundColor Green
        for ($i = 0; $i -lt $backups.Count; $i++) {
            Write-Host "  [$($i+1)] $($backups[$i].Name)" -ForegroundColor White
        }
        
        $selection = Read-Host "`n请选择备份编号 (1-$($backups.Count))"
        $selectedIndex = [int]$selection - 1
        
        if ($selectedIndex -ge 0 -and $selectedIndex -lt $backups.Count) {
            $BackupPath = $backups[$selectedIndex].FullName
        } else {
            Write-Host "❌ 无效的选择" -ForegroundColor Red
            exit
        }
    } else {
        Write-Host "❌ 备份目录不存在: $backupRootDir" -ForegroundColor Red
        Write-Host "请先运行备份脚本或手动指定备份路径" -ForegroundColor Yellow
        exit
    }
}

# 验证备份路径
if (-not (Test-Path $BackupPath)) {
    Write-Host "❌ 备份路径不存在: $BackupPath" -ForegroundColor Red
    exit
}

Write-Host "`n📂 备份路径: $BackupPath" -ForegroundColor Cyan
Write-Host "📂 目标路径: $targetDir" -ForegroundColor Cyan

# 创建目标目录
if (-not (Test-Path $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
    Write-Host "✅ 创建目标目录" -ForegroundColor Green
}

# 警告提示
Write-Host "`n⚠️  警告: 此操作将覆盖现有的配置文件!" -ForegroundColor Yellow
$confirm = Read-Host "确定要继续吗? (Y/N)"

if ($confirm -ne "Y" -and $confirm -ne "y") {
    Write-Host "❌ 操作已取消" -ForegroundColor Yellow
    exit
}

# 恢复文件
Write-Host "`n🔄 开始恢复配置文件..." -ForegroundColor Cyan

$files = Get-ChildItem -Path $BackupPath -File
$successCount = 0
$failCount = 0

foreach ($file in $files) {
    if ($file.Name -eq "README.txt") {
        continue
    }
    
    try {
        $targetFile = Join-Path $targetDir $file.Name
        Copy-Item $file.FullName -Destination $targetFile -Force
        Write-Host "✅ 已恢复: $($file.Name)" -ForegroundColor Green
        $successCount++
    } catch {
        Write-Host "❌ 恢复失败: $($file.Name) - $($_.Exception.Message)" -ForegroundColor Red
        $failCount++
    }
}

Write-Host "`n📊 恢复完成!" -ForegroundColor Cyan
Write-Host "   成功: $successCount 个文件" -ForegroundColor Green
if ($failCount -gt 0) {
    Write-Host "   失败: $failCount 个文件" -ForegroundColor Red
}

# 检查并提示修改 config.yml
$configFile = Join-Path $targetDir "config.yml"
if (Test-Path $configFile) {
    Write-Host "`n⚠️  重要提示:" -ForegroundColor Yellow
    Write-Host "   请检查 config.yml 中的 credentials-file 路径" -ForegroundColor Yellow
    Write-Host "   确保用户名正确: $env:USERNAME" -ForegroundColor Yellow
    Write-Host "`n   当前路径应为:" -ForegroundColor White
    Write-Host "   $targetDir\{tunnel-id}.json" -ForegroundColor Cyan
    
    $openConfig = Read-Host "`n是否打开 config.yml 进行编辑? (Y/N)"
    if ($openConfig -eq "Y" -or $openConfig -eq "y") {
        notepad $configFile
    }
}

# 测试验证
Write-Host "`n🔍 运行验证测试..." -ForegroundColor Cyan

try {
    $validateResult = cloudflared tunnel ingress validate 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ 配置文件验证通过!" -ForegroundColor Green
    } else {
        Write-Host "❌ 配置文件验证失败，请检查配置" -ForegroundColor Red
        Write-Host $validateResult -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  无法运行验证（cloudflared 可能未安装）" -ForegroundColor Yellow
}

# 下一步提示
Write-Host "`n📝 下一步操作:" -ForegroundColor Cyan
Write-Host "   1. 确认 config.yml 中的用户名路径已修改" -ForegroundColor White
Write-Host "   2. 启动本地服务: yarn dev (端口 3000)" -ForegroundColor White
Write-Host "   3. 启动 Tunnel: cloudflared tunnel run alustars-crm-tunnel" -ForegroundColor White
Write-Host "   4. 测试访问: https://alustarscrm.site" -ForegroundColor White
Write-Host "`n📚 详细文档: D:\AlustarsCRM\docs\cloudflared-deployment.md" -ForegroundColor Cyan
