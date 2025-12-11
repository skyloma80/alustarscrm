# Cloudflared 配置备份脚本
# 用途: 备份 cloudflared 配置文件到项目目录

$backupDir = "D:\AlustarsCRM\backups\cloudflared"
$sourceDir = "$env:USERPROFILE\.cloudflared"

# 创建备份目录
if (-not (Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    Write-Host "✅ 创建备份目录: $backupDir" -ForegroundColor Green
}

# 获取当前时间戳
$timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$backupFolder = Join-Path $backupDir $timestamp

New-Item -ItemType Directory -Path $backupFolder -Force | Out-Null

# 备份文件
Write-Host "`n📦 开始备份 Cloudflared 配置..." -ForegroundColor Cyan

# 1. 备份 config.yml
$configFile = Join-Path $sourceDir "config.yml"
if (Test-Path $configFile) {
    Copy-Item $configFile -Destination $backupFolder
    Write-Host "✅ 已备份: config.yml" -ForegroundColor Green
} else {
    Write-Host "❌ 未找到: config.yml" -ForegroundColor Red
}

# 2. 备份凭证文件 (*.json)
$jsonFiles = Get-ChildItem -Path $sourceDir -Filter "*.json" -ErrorAction SilentlyContinue
if ($jsonFiles) {
    foreach ($file in $jsonFiles) {
        Copy-Item $file.FullName -Destination $backupFolder
        Write-Host "✅ 已备份: $($file.Name)" -ForegroundColor Green
    }
} else {
    Write-Host "⚠️  未找到凭证文件 (.json)" -ForegroundColor Yellow
}

# 3. 创建说明文件
$readmeContent = @"
# Cloudflared 配置备份

备份时间: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
备份用户: $env:USERNAME
备份机器: $env:COMPUTERNAME

## 包含文件
- config.yml: Tunnel 配置文件
- *.json: Tunnel 凭证文件

## 恢复方法

### Windows
将这些文件复制到:
C:\Users\{你的用户名}\.cloudflared\

### 注意事项
1. 复制后需要修改 config.yml 中的 credentials-file 路径
2. 确保路径中的用户名是新电脑的用户名
3. 确保本地服务 (localhost:3000 和 localhost:54321) 正在运行

## 详细文档
查看: D:\AlustarsCRM\docs\cloudflared-deployment.md
"@

$readmeFile = Join-Path $backupFolder "README.txt"
$readmeContent | Out-File -FilePath $readmeFile -Encoding UTF8

Write-Host "✅ 已创建说明文件: README.txt" -ForegroundColor Green

# 统计
$fileCount = (Get-ChildItem $backupFolder).Count
Write-Host "`n📊 备份完成!" -ForegroundColor Cyan
Write-Host "   备份位置: $backupFolder" -ForegroundColor White
Write-Host "   文件数量: $fileCount" -ForegroundColor White
Write-Host "`n💡 提示: 请妥善保管这些文件，它们包含敏感信息！" -ForegroundColor Yellow

# 询问是否打开备份目录
$openFolder = Read-Host "`n是否打开备份目录? (Y/N)"
if ($openFolder -eq "Y" -or $openFolder -eq "y") {
    Invoke-Item $backupFolder
}
