# Set access token and link
$env:SUPABASE_ACCESS_TOKEN = "sbp_65fc03f2feeb8b0634af70b74a93214e9c4c3b60"

Write-Host "Access token set!" -ForegroundColor Green
Write-Host "Linking to project bqdihfhjqjfvmzbhkvub..." -ForegroundColor Yellow
Write-Host ""

supabase link --project-ref bqdihfhjqjfvmzbhkvub
