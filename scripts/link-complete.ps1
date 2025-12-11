# ==========================================
# Complete Supabase Link Command
# ==========================================

$PROJECT_REF = "bqdihfhjqjfvmzbhkvub"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Supabase Link - Complete Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Database Password
Write-Host "Step 1: Enter Database Password" -ForegroundColor Yellow
Write-Host "(Set when creating the Supabase project)" -ForegroundColor Gray
Write-Host ""
$securePassword = Read-Host "Database password" -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$dbPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

if ([string]::IsNullOrWhiteSpace($dbPassword)) {
    Write-Host ""
    Write-Host "Error: Database password is required!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 2: Access Token (Optional but recommended)
Write-Host "Step 2: Personal Access Token (Optional)" -ForegroundColor Yellow
Write-Host "Leave blank to skip, or get from:" -ForegroundColor Gray
Write-Host "https://supabase.com/dashboard/account/tokens" -ForegroundColor Cyan
Write-Host ""
$accessToken = Read-Host "Access token (or press Enter to skip)"

if (-not [string]::IsNullOrWhiteSpace($accessToken)) {
    $env:SUPABASE_ACCESS_TOKEN = $accessToken
    Write-Host "Access token set" -ForegroundColor Green
} else {
    Write-Host "Skipping access token (may require browser login)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 3: Link with full parameters
Write-Host "Step 3: Linking to project..." -ForegroundColor Yellow
Write-Host "Project: $PROJECT_REF" -ForegroundColor Gray
Write-Host ""

try {
    # Build the command
    $linkCmd = "supabase link --project-ref $PROJECT_REF --password `"$dbPassword`" --debug"
    
    Write-Host "Executing: supabase link --project-ref $PROJECT_REF --password *** --debug" -ForegroundColor Gray
    Write-Host ""
    
    # Execute
    Invoke-Expression $linkCmd
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "  Success! Project linked" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Linked to:" -ForegroundColor Yellow
        Write-Host "  Project: $PROJECT_REF" -ForegroundColor White
        Write-Host "  URL: https://$PROJECT_REF.supabase.co" -ForegroundColor White
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Yellow
        Write-Host "  1. Push migrations:" -ForegroundColor Gray
        Write-Host "     supabase db push" -ForegroundColor White
        Write-Host ""
        Write-Host "  2. Check remote status:" -ForegroundColor Gray
        Write-Host "     supabase db remote list" -ForegroundColor White
        Write-Host ""
        Write-Host "  3. Generate types:" -ForegroundColor Gray
        Write-Host "     supabase gen types typescript --linked > lib/supabase/types.ts" -ForegroundColor White
        Write-Host ""
    } else {
        Write-Host ""
        Write-Host "Link failed!" -ForegroundColor Red
        Write-Host ""
        Write-Host "Common issues:" -ForegroundColor Yellow
        Write-Host "  1. Wrong database password" -ForegroundColor Gray
        Write-Host "  2. Network issue (try VPN)" -ForegroundColor Gray
        Write-Host "  3. Invalid access token" -ForegroundColor Gray
        Write-Host ""
        Write-Host "Try again with --debug flag for more details" -ForegroundColor Gray
        Write-Host ""
    }
} catch {
    Write-Host ""
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host ""
}

# Clear sensitive data
$dbPassword = $null
$accessToken = $null
[System.GC]::Collect()
