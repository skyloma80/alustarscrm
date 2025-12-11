# ======================================
# Link to Remote Supabase Project
# ======================================

$PROJECT_REF = "bqdihfhjqjfvmzbhkvub"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Supabase Link Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Get Access Token
Write-Host "Step 1: Get Personal Access Token" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Visit: https://supabase.com/dashboard/account/tokens" -ForegroundColor Gray
Write-Host "2. Click 'Generate new token'" -ForegroundColor Gray
Write-Host "3. Name: AlustarsCRM-CLI" -ForegroundColor Gray
Write-Host "4. Copy the token (starts with sbp_)" -ForegroundColor Gray
Write-Host ""

$token = Read-Host "Please paste your access token here"

if ([string]::IsNullOrWhiteSpace($token)) {
    Write-Host ""
    Write-Host "Error: Token is required!" -ForegroundColor Red
    exit 1
}

if (-not $token.StartsWith("sbp_")) {
    Write-Host ""
    Write-Host "Warning: Token should start with 'sbp_'" -ForegroundColor Yellow
    Write-Host "Current token: $($token.Substring(0, [Math]::Min(10, $token.Length)))..." -ForegroundColor Gray
    Write-Host ""
    $confirm = Read-Host "Continue anyway? (y/n)"
    if ($confirm -ne "y") {
        exit 1
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 2: Set Environment Variable
Write-Host "Step 2: Setting up environment..." -ForegroundColor Yellow
$env:SUPABASE_ACCESS_TOKEN = $token
Write-Host "OK - Access token set" -ForegroundColor Green
Write-Host ""

# Step 3: Link Project
Write-Host "Step 3: Linking to project $PROJECT_REF..." -ForegroundColor Yellow
Write-Host ""

try {
    # Run supabase link
    $output = supabase link --project-ref $PROJECT_REF 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "  Success! Project linked successfully" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Yellow
        Write-Host "  1. Push migrations: supabase db push" -ForegroundColor Gray
        Write-Host "  2. Check status: supabase status" -ForegroundColor Gray
        Write-Host ""
    } else {
        Write-Host ""
        Write-Host "Error during linking:" -ForegroundColor Red
        Write-Host $output -ForegroundColor Red
        Write-Host ""
        
        # Check if it's asking for database password
        if ($output -match "password") {
            Write-Host "Tip: You may need to enter your database password" -ForegroundColor Yellow
            Write-Host "The password was set when you created the Supabase project" -ForegroundColor Gray
        }
    }
} catch {
    Write-Host ""
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host ""
}
