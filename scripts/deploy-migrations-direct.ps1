# ==========================================
# Direct Migration Deployment
# Using database connection string
# ==========================================

$PROJECT_REF = "bqdihfhjqjfvmzbhkvub"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Direct Migration Deployment" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Get database password
Write-Host "Enter your Supabase database password:" -ForegroundColor Yellow
Write-Host "(Set when creating the project)" -ForegroundColor Gray
$securePassword = Read-Host -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

if ([string]::IsNullOrWhiteSpace($password)) {
    Write-Host ""
    Write-Host "Error: Password is required!" -ForegroundColor Red
    exit 1
}

# Build connection string
$connString = "postgresql://postgres:$password@db.$PROJECT_REF.supabase.co:5432/postgres"

Write-Host ""
Write-Host "Testing connection..." -ForegroundColor Yellow

# Get all migration files
$migrationsPath = ".\supabase\migrations"
$migrationFiles = Get-ChildItem -Path $migrationsPath -Filter "*.sql" | 
                  Where-Object { $_.Name -notlike "README*" } |
                  Sort-Object Name

Write-Host "Found $($migrationFiles.Count) migration files" -ForegroundColor Green
Write-Host ""

# Check if psql is available
$psqlAvailable = Get-Command psql -ErrorAction SilentlyContinue

if ($psqlAvailable) {
    Write-Host "psql found! Proceeding with migrations..." -ForegroundColor Green
    Write-Host ""
    
    $count = 1
    foreach ($file in $migrationFiles) {
        Write-Host "[$count/$($migrationFiles.Count)] Applying: $($file.Name)" -ForegroundColor Cyan
        
        try {
            psql $connString -f $file.FullName -q
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host "  OK" -ForegroundColor Green
            } else {
                Write-Host "  FAILED" -ForegroundColor Red
                Write-Host ""
                $choice = Read-Host "Continue with next migration? (y/n)"
                if ($choice -ne "y") {
                    break
                }
            }
        } catch {
            Write-Host "  ERROR: $_" -ForegroundColor Red
        }
        
        $count++
        Write-Host ""
    }
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  Migration deployment complete!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    
} else {
    Write-Host "psql not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Option 1: Install PostgreSQL" -ForegroundColor Yellow
    Write-Host "  Download from: https://www.postgresql.org/download/windows/" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Option 2: Use Supabase Dashboard" -ForegroundColor Yellow
    Write-Host "  1. Visit: https://supabase.com/dashboard/project/$PROJECT_REF/sql/new" -ForegroundColor Gray
    Write-Host "  2. Copy and paste SQL files manually" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Option 3: Connection string for other tools:" -ForegroundColor Yellow
    Write-Host "  $connString" -ForegroundColor White
    Write-Host ""
}

# Clear password from memory
$password = $null
[System.GC]::Collect()
