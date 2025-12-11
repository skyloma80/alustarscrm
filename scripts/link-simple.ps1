# ==========================================
# Simple Supabase Link (No Access Token)
# ==========================================

$PROJECT_REF = "bqdihfhjqjfvmzbhkvub"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Supabase Link (Simple)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Only need database password
Write-Host "Enter your Supabase database password:" -ForegroundColor Yellow
Write-Host "(The password you set when creating the project)" -ForegroundColor Gray
Write-Host ""

$securePassword = Read-Host -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$dbPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

if ([string]::IsNullOrWhiteSpace($dbPassword)) {
    Write-Host ""
    Write-Host "Error: Password is required!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Linking to project $PROJECT_REF..." -ForegroundColor Yellow
Write-Host ""

# Link with password only (no access token needed)
$output = supabase link --project-ref $PROJECT_REF --password "$dbPassword" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  Success!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next: Push migrations" -ForegroundColor Yellow
    Write-Host "  supabase db push" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "Failed to link!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error output:" -ForegroundColor Yellow
    Write-Host $output -ForegroundColor Red
    Write-Host ""
    
    if ($output -match "password|authentication") {
        Write-Host "Tip: Check your database password" -ForegroundColor Yellow
        Write-Host "You can reset it in Supabase Dashboard:" -ForegroundColor Gray
        Write-Host "https://supabase.com/dashboard/project/$PROJECT_REF/settings/database" -ForegroundColor Cyan
    }
    
    if ($output -match "access token") {
        Write-Host ""
        Write-Host "If it requires access token, generate one:" -ForegroundColor Yellow
        Write-Host "1. Visit: https://supabase.com/dashboard/account/tokens" -ForegroundColor Gray
        Write-Host "2. Click 'Generate new token'" -ForegroundColor Gray
        Write-Host "3. Copy token (format: sbp_xxxxx...)" -ForegroundColor Gray
        Write-Host "4. Set: `$env:SUPABASE_ACCESS_TOKEN = 'sbp_xxxxx...'" -ForegroundColor Gray
        Write-Host "5. Run this script again" -ForegroundColor Gray
    }
}

# Clear password
$dbPassword = $null
[System.GC]::Collect()
