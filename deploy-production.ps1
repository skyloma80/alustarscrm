# Next.js 生产部署脚本（Windows PowerShell）
# 不使用 Docker，直接在 Windows 上运行

Write-Host "🚀 开始部署 Next.js 应用..." -ForegroundColor Green

# 1. 安装依赖
Write-Host "`n📦 安装生产依赖..." -ForegroundColor Yellow
yarn install --production=false

# 2. 构建应用
Write-Host "`n🔨 构建生产版本..." -ForegroundColor Yellow
$env:NODE_ENV = "production"
yarn build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 构建失败！" -ForegroundColor Red
    exit 1
}

Write-Host "`n✅ 构建成功！" -ForegroundColor Green

# 3. 启动选项
Write-Host "`n请选择启动方式：" -ForegroundColor Cyan
Write-Host "1. 使用 PM2（推荐，支持进程管理）"
Write-Host "2. 直接使用 Node.js"
Write-Host "3. 仅构建，不启动"

$choice = Read-Host "请输入选项 (1/2/3)"

switch ($choice) {
    "1" {
        # 使用 PM2
        Write-Host "`n🔧 使用 PM2 启动..." -ForegroundColor Yellow
        
        # 检查 PM2 是否安装
        $pm2Exists = Get-Command pm2 -ErrorAction SilentlyContinue
        if (-not $pm2Exists) {
            Write-Host "📦 安装 PM2..." -ForegroundColor Yellow
            npm install -g pm2
            npm install -g pm2-windows-startup
            pm2-startup install
        }
        
        # 停止旧进程
        pm2 stop alustars-crm -ErrorAction SilentlyContinue
        pm2 delete alustars-crm -ErrorAction SilentlyContinue
        
        # 启动新进程
        pm2 start yarn --name "alustars-crm" -- start
        pm2 save
        
        Write-Host "`n✅ 应用已通过 PM2 启动！" -ForegroundColor Green
        Write-Host "📊 查看状态: pm2 status" -ForegroundColor Cyan
        Write-Host "📋 查看日志: pm2 logs alustars-crm" -ForegroundColor Cyan
        Write-Host "🔄 重启应用: pm2 restart alustars-crm" -ForegroundColor Cyan
        Write-Host "⏹️  停止应用: pm2 stop alustars-crm" -ForegroundColor Cyan
    }
    "2" {
        # 直接使用 Node.js
        Write-Host "`n🚀 直接启动应用..." -ForegroundColor Yellow
        Write-Host "应用运行在: http://localhost:3000" -ForegroundColor Cyan
        Write-Host "按 Ctrl+C 停止" -ForegroundColor Yellow
        yarn start
    }
    "3" {
        Write-Host "`n✅ 构建完成！" -ForegroundColor Green
        Write-Host "运行以下命令启动应用：" -ForegroundColor Cyan
        Write-Host "  yarn start" -ForegroundColor White
    }
    default {
        Write-Host "❌ 无效选项！" -ForegroundColor Red
    }
}
