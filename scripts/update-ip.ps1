# 自动更新.env.local中的IP地址
# 用法: .\scripts\update-ip.ps1

# 获取当前局域网IP
$ip = (Get-NetIPAddress -AddressFamily IPv4 | 
       Where-Object { $_.IPAddress -match '^(192\.168\.|172\.|10\.)' -and $_.PrefixOrigin -eq 'Dhcp' } | 
       Select-Object -First 1).IPAddress

if ($ip) {
    Write-Host "检测到局域网IP: $ip" -ForegroundColor Green
    
    # 读取.env.local
    $envFile = ".env.local"
    if (Test-Path $envFile) {
        $content = Get-Content $envFile -Raw
        
        # 替换IP地址
        $newContent = $content -replace 'http://\d+\.\d+\.\d+\.\d+:54321', "http://$($ip):54321"
        
        # 写回文件
        $newContent | Out-File -FilePath $envFile -Encoding utf8 -NoNewline
        
        Write-Host "✅ .env.local 已更新为: http://$($ip):54321" -ForegroundColor Green
        Write-Host "请重启 npm run dev 以应用更改" -ForegroundColor Yellow
    } else {
        Write-Host "❌ 未找到 .env.local 文件" -ForegroundColor Red
    }
} else {
    Write-Host "❌ 未检测到局域网IP地址" -ForegroundColor Red
}
