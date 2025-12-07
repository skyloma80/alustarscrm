# =====================================================
# Execute all migrations in dependency order
# =====================================================

$dbHost = "localhost"
$dbPort = "54422"
$dbName = "postgres"
$dbUser = "postgres"
$dbPassword = "postgres"

$env:PGPASSWORD = $dbPassword

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Executing migrations in order..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

$migrations = Get-ChildItem -Path . -Filter "*.sql" | 
    Where-Object { $_.Name -match '^\d{3}_' } |
    Sort-Object Name

Write-Host "Total migrations: $($migrations.Count)
" -ForegroundColor Green

$currentMigration = 0
foreach ($migration in $migrations) {
    $currentMigration++
    Write-Host "[$currentMigration/$($migrations.Count)] Executing: $($migration.Name)" -ForegroundColor Yellow
    
    psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $migration.FullName
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "鉁?Error executing $($migration.Name)!" -ForegroundColor Red
        Remove-Item Env:\PGPASSWORD
        exit 1
    }
    
    Write-Host "  鉁?Success" -ForegroundColor Green
}

Remove-Item Env:\PGPASSWORD

Write-Host "
=========================================" -ForegroundColor Cyan
Write-Host "All migrations executed successfully!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
