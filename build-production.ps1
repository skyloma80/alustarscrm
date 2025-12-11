# 🚀 生产环境构建脚本
# 用于在本地构建生产版本并部署到服务器
# 
# 使用方法:
#   .\build-production.ps1
#
# 注意事项:
#   - 构建时会使用下面设置的环境变量
#   - NEXT_PUBLIC_* 变量会被打包到 JS 文件中
#   - 如需修改 Supabase URL，请修改下面的变量值

Write-Host "🔧 设置生产环境变量..." -ForegroundColor Cyan

# 设置环境变量（生产环境配置）
$env:NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321"
$env:NEXT_PUBLIC_SUPABASE_URL_LAN = "http://192.168.0.100:54321"
$env:NEXT_PUBLIC_SUPABASE_URL_EXTERNAL = "https://db.alustarscrm.site"
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"
$env:SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU"

Write-Host "✅ 环境变量已设置" -ForegroundColor Green
Write-Host "   NEXT_PUBLIC_SUPABASE_URL = $env:NEXT_PUBLIC_SUPABASE_URL" -ForegroundColor Gray
Write-Host "   NEXT_PUBLIC_SUPABASE_URL_LAN = $env:NEXT_PUBLIC_SUPABASE_URL_LAN" -ForegroundColor Gray
Write-Host "   NEXT_PUBLIC_SUPABASE_URL_EXTERNAL = $env:NEXT_PUBLIC_SUPABASE_URL_EXTERNAL" -ForegroundColor Gray

Write-Host ""
Write-Host "🧹 清理构建缓存..." -ForegroundColor Cyan

# 清理旧的构建产物
if (Test-Path ".next") {
    Remove-Item -Recurse -Force .next
    Write-Host "✅ 已清理 .next 文件夹" -ForegroundColor Green
}

Write-Host ""
Write-Host "🏗️  开始构建..." -ForegroundColor Cyan

# 构建
yarn build

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ 构建成功！" -ForegroundColor Green
    Write-Host "📦 构建产物位于: .next/" -ForegroundColor Gray
    Write-Host ""
    Write-Host "下一步：" -ForegroundColor Yellow
    Write-Host "  1. 上传 .next/ 文件夹到服务器" -ForegroundColor Gray
    Write-Host "  2. 在服务器运行: yarn start" -ForegroundColor Gray
} else {
    Write-Host ""
    Write-Host "❌ 构建失败！" -ForegroundColor Red
    exit 1
}
