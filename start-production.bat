@echo off
echo ====================================
echo   Alustars CRM 生产环境启动
echo ====================================
echo.

REM 设置环境变量
set NODE_ENV=production
set PORT=3000

REM 检查是否已构建
if not exist ".next" (
    echo [错误] 未找到构建文件！请先运行: yarn build
    pause
    exit /b 1
)

echo [信息] 启动生产服务器...
echo [信息] 访问地址: http://localhost:3000
echo [信息] 按 Ctrl+C 停止服务器
echo.

REM 启动 Next.js
yarn start

pause
