# =====================================================
# 自动清理旧RFQ表代码
# =====================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "清理旧RFQ表代码" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$rootPath = Split-Path -Parent $PSScriptRoot

# 需要处理的文件夹
$foldersToProcess = @(
    "$rootPath\app\api\rfqs",
    "$rootPath\app\rfqs",
    "$rootPath\app\projects"
)

# 替换规则
$replacements = @{
    "rfq_records" = "rfqs"
    "rfq_supplier_records" = "rfq_suppliers"
}

$totalFiles = 0
$totalReplacements = 0

foreach ($folder in $foldersToProcess) {
    if (Test-Path $folder) {
        Write-Host "处理文件夹: $folder" -ForegroundColor Yellow
        
        # 查找所有 .ts 和 .tsx 文件
        $files = Get-ChildItem -Path $folder -Include *.ts,*.tsx -Recurse
        
        foreach ($file in $files) {
            $content = Get-Content $file.FullName -Raw
            $originalContent = $content
            $fileReplaced = $false
            
            foreach ($old in $replacements.Keys) {
                $new = $replacements[$old]
                
                if ($content -match $old) {
                    $content = $content -replace [regex]::Escape($old), $new
                    $fileReplaced = $true
                    
                    # 计算替换次数
                    $matches = [regex]::Matches($originalContent, [regex]::Escape($old))
                    $count = $matches.Count
                    $totalReplacements += $count
                    
                    Write-Host "  ✓ $($file.Name): $old → $new ($count 处)" -ForegroundColor Green
                }
            }
            
            if ($fileReplaced) {
                # 保存修改后的文件
                Set-Content -Path $file.FullName -Value $content -NoNewline
                $totalFiles++
            }
        }
    } else {
        Write-Host "⚠️  文件夹不存在: $folder" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "清理完成！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "修改的文件数: $totalFiles" -ForegroundColor Yellow
Write-Host "替换次数: $totalReplacements" -ForegroundColor Yellow
Write-Host ""
Write-Host "下一步：" -ForegroundColor Cyan
Write-Host "1. 检查修改后的文件是否正确" -ForegroundColor White
Write-Host "2. 运行 npm run dev 测试功能" -ForegroundColor White
Write-Host "3. 手动调整需要额外修改的逻辑" -ForegroundColor White
Write-Host ""

Read-Host "按任意键退出"
