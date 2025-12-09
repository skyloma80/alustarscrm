# Supabase 防火墙规则更新脚本
# 从 5442X 端口更新为 5432X 端口

Write-Host "🔥 开始更新 Supabase 防火墙规则..." -ForegroundColor Cyan

# 删除旧规则（5442X）
Write-Host "`n📌 删除旧防火墙规则..." -ForegroundColor Yellow
Remove-NetFirewallRule -DisplayName "Supabase API (54421)" -ErrorAction SilentlyContinue
Remove-NetFirewallRule -DisplayName "Supabase DB (54422)" -ErrorAction SilentlyContinue
Remove-NetFirewallRule -DisplayName "Supabase Studio (54423)" -ErrorAction SilentlyContinue
Remove-NetFirewallRule -DisplayName "Supabase Inbucket (54424)" -ErrorAction SilentlyContinue
Write-Host "✅ 旧规则已删除" -ForegroundColor Green

# 添加新规则（5432X）
Write-Host "`n📌 添加新防火墙规则..." -ForegroundColor Yellow

New-NetFirewallRule `
  -DisplayName "Supabase API (54321)" `
  -Direction Inbound `
  -LocalPort 54321 `
  -Protocol TCP `
  -Action Allow `
  -Profile Domain,Private,Public

New-NetFirewallRule `
  -DisplayName "Supabase DB (54322)" `
  -Direction Inbound `
  -LocalPort 54322 `
  -Protocol TCP `
  -Action Allow `
  -Profile Domain,Private,Public

New-NetFirewallRule `
  -DisplayName "Supabase Studio (54323)" `
  -Direction Inbound `
  -LocalPort 54323 `
  -Protocol TCP `
  -Action Allow `
  -Profile Domain,Private,Public

New-NetFirewallRule `
  -DisplayName "Supabase Inbucket (54324)" `
  -Direction Inbound `
  -LocalPort 54324 `
  -Protocol TCP `
  -Action Allow `
  -Profile Domain,Private,Public

Write-Host "✅ 新规则已添加" -ForegroundColor Green

# 显示当前规则
Write-Host "`n📋 当前 Supabase 防火墙规则:" -ForegroundColor Cyan
Get-NetFirewallRule -DisplayName "Supabase*" | 
  Select-Object DisplayName, Enabled, Direction | 
  Format-Table -AutoSize

Write-Host "`n✅ 防火墙规则更新完成！" -ForegroundColor Green
Write-Host "📝 下一步：重启 Supabase 服务" -ForegroundColor Yellow
