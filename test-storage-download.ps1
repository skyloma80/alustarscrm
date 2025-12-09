# Supabase Storage 下载测试脚本

$SUPABASE_URL = "http://127.0.0.1:54321"
$SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"

$filePath = "EEG/456/quotations/QUO-2025-00002/Quotation-QUO-2025-00002-en.pdf"
$bucketId = "documents"
$storageUrl = "$SUPABASE_URL/storage/v1/object/$bucketId/$filePath"

Write-Host "🔍 测试 Supabase Storage 下载" -ForegroundColor Cyan
Write-Host "URL: $storageUrl" -ForegroundColor Gray
Write-Host ("=" * 80) -ForegroundColor Gray

# 测试 1: 不带认证
Write-Host "`n📝 测试 1: 不带认证" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri $storageUrl -Method GET -ErrorAction Stop
    Write-Host "✅ 状态码: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "✅ 文件大小: $($response.Content.Length) 字节" -ForegroundColor Green
    
    # 保存文件
    [System.IO.File]::WriteAllBytes("$PSScriptRoot\test-download-1.pdf", $response.Content)
    Write-Host "✅ 文件已保存为 test-download-1.pdf" -ForegroundColor Green
}
catch {
    Write-Host "❌ 失败!" -ForegroundColor Red
    Write-Host "状态码: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    Write-Host "错误: $($_.Exception.Message)" -ForegroundColor Red
}

# 测试 2: 带 anon key
Write-Host "`n📝 测试 2: 带 anon key 认证" -ForegroundColor Yellow
try {
    $headers = @{
        "apikey" = $SUPABASE_ANON_KEY
        "Authorization" = "Bearer $SUPABASE_ANON_KEY"
    }
    
    $response = Invoke-WebRequest -Uri $storageUrl -Method GET -Headers $headers -ErrorAction Stop
    Write-Host "✅ 状态码: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "✅ 文件大小: $($response.Content.Length) 字节" -ForegroundColor Green
    
    # 保存文件
    [System.IO.File]::WriteAllBytes("$PSScriptRoot\test-download-2.pdf", $response.Content)
    Write-Host "✅ 文件已保存为 test-download-2.pdf" -ForegroundColor Green
}
catch {
    Write-Host "❌ 失败!" -ForegroundColor Red
    Write-Host "状态码: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    Write-Host "错误: $($_.Exception.Message)" -ForegroundColor Red
}

# 测试 3: 检查物理文件是否存在
Write-Host "`n📝 测试 3: 检查物理文件" -ForegroundColor Yellow
$physicalPath = "D:\AlustarsCRM\supabase\.volumes\storage\$filePath"
Write-Host "物理路径: $physicalPath" -ForegroundColor Gray

if (Test-Path $physicalPath) {
    $fileInfo = Get-Item $physicalPath
    Write-Host "✅ 物理文件存在!" -ForegroundColor Green
    Write-Host "  大小: $($fileInfo.Length) 字节" -ForegroundColor Gray
    Write-Host "  创建时间: $($fileInfo.CreationTime)" -ForegroundColor Gray
    Write-Host "  修改时间: $($fileInfo.LastWriteTime)" -ForegroundColor Gray
} else {
    Write-Host "❌ 物理文件不存在!" -ForegroundColor Red
}

# 测试 4: 直接读取物理文件
Write-Host "`n📝 测试 4: 直接读取物理文件" -ForegroundColor Yellow
if (Test-Path $physicalPath) {
    try {
        $fileBytes = [System.IO.File]::ReadAllBytes($physicalPath)
        Write-Host "✅ 成功读取物理文件!" -ForegroundColor Green
        Write-Host "  文件大小: $($fileBytes.Length) 字节" -ForegroundColor Gray
        
        # 保存副本
        [System.IO.File]::WriteAllBytes("$PSScriptRoot\test-download-direct.pdf", $fileBytes)
        Write-Host "✅ 副本已保存为 test-download-direct.pdf" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ 读取失败: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`n$("=" * 80)" -ForegroundColor Gray
Write-Host "✅ 测试完成" -ForegroundColor Cyan
