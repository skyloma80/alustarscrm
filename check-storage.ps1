# 检查 Storage 文件完整性

$storagePath = "D:\AlustarsCRM\supabase\.volumes\storage"

Write-Host "🔍 检查 Storage 文件..." -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`n" -ForegroundColor Gray

# 检查文件夹是否存在
if (-not (Test-Path $storagePath)) {
    Write-Host "❌ Storage 文件夹不存在: $storagePath" -ForegroundColor Red
    Write-Host "💡 需要从原电脑复制 .volumes\storage 文件夹" -ForegroundColor Yellow
    exit 1
}

# 统计文件数量
$files = Get-ChildItem -Path $storagePath -Recurse -File
$fileCount = $files.Count

Write-Host "📊 Storage 统计:" -ForegroundColor Green
Write-Host "   文件夹: $storagePath" -ForegroundColor Gray
Write-Host "   文件数量: $fileCount" -ForegroundColor Gray
Write-Host ""

# 列出所有文件
if ($fileCount -eq 0) {
    Write-Host "⚠️  Storage 文件夹为空！" -ForegroundColor Yellow
    Write-Host "💡 需要从原电脑复制文件" -ForegroundColor Yellow
} else {
    Write-Host "📁 Storage 文件列表:" -ForegroundColor Green
    $files | ForEach-Object {
        $size = [math]::Round($_.Length / 1KB, 2)
        Write-Host "   ✓ $($_.FullName.Replace($storagePath, '')) ($size KB)" -ForegroundColor Gray
    }
}

Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray

# 检查数据库记录
Write-Host "`n🗄️  检查数据库记录..." -ForegroundColor Cyan

$env:PGPASSWORD = "postgres"
$dbRecords = psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -t -c "SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'documents';" 2>$null

if ($LASTEXITCODE -eq 0) {
    Write-Host "   数据库文件记录: $($dbRecords.Trim()) 条" -ForegroundColor Gray
    
    if ($dbRecords.Trim() -ne $fileCount.ToString()) {
        Write-Host "   ⚠️  数据库记录与实际文件数量不一致！" -ForegroundColor Yellow
    }
} else {
    Write-Host "   ⚠️  无法连接数据库（可能 psql 未安装）" -ForegroundColor Yellow
}

Write-Host "`n✅ 检查完成" -ForegroundColor Green
