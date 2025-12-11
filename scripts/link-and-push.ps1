# ==========================================
# Link and Push Migrations in One Go
# ==========================================

$PROJECT_REF = "bqdihfhjqjfvmzbhkvub"
$ACCESS_TOKEN = "sbp_65fc03f2feeb8b0634af70b74a93214e9c4c3b60"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Supabase Deployment" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Set access token
$env:SUPABASE_ACCESS_TOKEN = $ACCESS_TOKEN

# Step 1: Verify link
Write-Host "Step 1: Verifying project link..." -ForegroundColor Yellow
Write-Host ""

$linkStatus = supabase status 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "Linking to project $PROJECT_REF..." -ForegroundColor Yellow
    supabase link --project-ref $PROJECT_REF
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "Failed to link!" -ForegroundColor Red
        exit 1
    }
    Write-Host "Linked successfully!" -ForegroundColor Green
} else {
    Write-Host "Already linked!" -ForegroundColor Green
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 2: Push migrations
Write-Host "Step 2: Pushing migrations to remote database..." -ForegroundColor Yellow
Write-Host ""

supabase db push

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  Success! Migrations deployed" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Yellow
    Write-Host "  1. Verify in Dashboard:" -ForegroundColor Gray
    Write-Host "     https://supabase.com/dashboard/project/$PROJECT_REF/editor" -ForegroundColor White
    Write-Host ""
    Write-Host "  2. Check tables created:" -ForegroundColor Gray
    Write-Host "     - customers" -ForegroundColor White
    Write-Host "     - projects" -ForegroundColor White
    Write-Host "     - products" -ForegroundColor White
    Write-Host "     - quotations" -ForegroundColor White
    Write-Host "     - orders" -ForegroundColor White
    Write-Host "     - and more..." -ForegroundColor White
    Write-Host ""
    Write-Host "  3. Configure .env.production with Supabase keys" -ForegroundColor Gray
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "Failed to push migrations!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Try checking the migrations manually in Dashboard:" -ForegroundColor Yellow
    Write-Host "https://supabase.com/dashboard/project/$PROJECT_REF/sql/new" -ForegroundColor Cyan
    Write-Host ""
}
