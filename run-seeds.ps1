# ==========================================
# Re-run seed files without database reset
# ==========================================

Write-Host "=========================================="
Write-Host "Running seed files without database reset"
Write-Host "=========================================="
Write-Host ""

# Seed files list
$seedFiles = @(
    "00_user.sql",
    "01_config_data.sql",
    "02_suppliers_data.sql",
    "03_customers_data.sql",
    "04_products_data.sql",
    "06_projects_data.sql",
    "07_rfq_sample_data.sql",
    "10_service_providers_data.sql",
    "11_user_config.sql",
    "12_app_config.sql",
    "13_test_order_for_pi.sql",
    "14_shipment_config.sql"
)

# Get database container name
Write-Host "Detecting Supabase container..."
$containerName = docker ps --filter "name=supabase_db" --format "{{.Names}}" | Select-Object -First 1

if (-not $containerName) {
    Write-Host "Error: Supabase database container not found" -ForegroundColor Red
    Write-Host "Please start Supabase first: supabase start" -ForegroundColor Yellow
    exit 1
}

Write-Host "Found container: $containerName" -ForegroundColor Green
Write-Host ""

# Execute each seed file
$count = 0
foreach ($file in $seedFiles) {
    $count++
    $filePath = "supabase\seeds\$file"
    
    if (Test-Path $filePath) {
        Write-Host "[$count/$($seedFiles.Count)] Executing $file..." -ForegroundColor Cyan
        
        # Execute SQL file using docker exec
        Get-Content $filePath | docker exec -i $containerName psql -U postgres -d postgres
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "  Success" -ForegroundColor Green
        } else {
            Write-Host "  Failed" -ForegroundColor Red
        }
    } else {
        Write-Host "[$count/$($seedFiles.Count)] Skipping $file (file not found)" -ForegroundColor Yellow
    }
    Write-Host ""
}

Write-Host "=========================================="
Write-Host "All seed files executed!" -ForegroundColor Green
Write-Host "=========================================="
Write-Host ""
Write-Host "To check SMTP config, run:" -ForegroundColor Yellow
Write-Host "SELECT user_id, smtp_host, smtp_user FROM user_settings;" -ForegroundColor Cyan
