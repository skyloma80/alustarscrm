@echo off
echo ========================================
echo 推送迁移到远程 Supabase 实例
echo ========================================
echo.

echo 1. 确保您已登录 Supabase CLI
echo    如果还没有登录，运行: supabase login
echo.

echo 2. 链接到远程项目（如果还没有链接）
echo    运行: supabase link --project-ref your-project-ref
echo.

echo 3. 推送迁移
supabase db push

echo.
echo ========================================
echo 完成！现在刷新您的应用即可
echo ========================================
pause
