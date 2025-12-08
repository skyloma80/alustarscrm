# Batch update all Card components to use global styles
# Remove custom styles like rounded-xl, border, shadow-sm, etc.

Write-Host "Starting batch update of Card styles..." -ForegroundColor Green

$appPath = Join-Path $PSScriptRoot "..\app"
$componentsPath = Join-Path $PSScriptRoot "..\components"

# Get all tsx files
$files = Get-ChildItem -Path $appPath, $componentsPath -Filter "*.tsx" -Recurse

$totalFiles = 0
$totalReplacements = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw -Encoding UTF8
    $originalContent = $content
    $fileReplacements = 0
    
    # Pattern 1: rounded-xl border shadow-sm (most common)
    $pattern1 = '<Card className="rounded-xl border shadow-sm">'
    $replacement1 = '<Card>'
    $content = $content -replace [regex]::Escape($pattern1), $replacement1
    if ($content -ne $originalContent) {
        $count = ([regex]::Matches($originalContent, [regex]::Escape($pattern1))).Count
        $fileReplacements += $count
        $originalContent = $content
    }
    
    # Pattern 2: rounded-xl shadow-sm border border-border
    $pattern2 = '<Card className="rounded-xl shadow-sm border border-border">'
    $replacement2 = '<Card>'
    $content = $content -replace [regex]::Escape($pattern2), $replacement2
    if ($content -ne $originalContent) {
        $count = ([regex]::Matches($originalContent, [regex]::Escape($pattern2))).Count
        $fileReplacements += $count
        $originalContent = $content
    }
    
    # Pattern 3: Other variants containing rounded and border
    # Match <Card className="rounded-[anything]border[anything]">
    # But keep other important classes (like p-6, cursor-pointer, etc.)
    $pattern3 = '<Card\s+className="([^"]*(?:rounded-xl|rounded-lg|rounded-2xl)[^"]*(?:border|shadow)[^"]*)">'
    $content = [regex]::Replace($content, $pattern3, {
        param($match)
        $classes = $match.Groups[1].Value
        
        # Remove these styles
        $classes = $classes -replace '\brounded-xl\b', ''
        $classes = $classes -replace '\brounded-lg\b', ''
        $classes = $classes -replace '\brounded-2xl\b', ''
        $classes = $classes -replace '\bborder\b(?!\-)', ''  # Remove border but keep border-dashed etc.
        $classes = $classes -replace '\bborder-border\b', ''
        $classes = $classes -replace '\bshadow-sm\b', ''
        $classes = $classes -replace '\bshadow-md\b', ''
        $classes = $classes -replace '\bbg-white\b', ''
        $classes = $classes -replace '\bbg-card\b', ''
        
        # Clean up extra spaces
        $classes = $classes -replace '\s+', ' '
        $classes = $classes.Trim()
        
        if ($classes -eq '') {
            '<Card>'
        } else {
            "<Card className=`"$classes`">"
        }
    })
    
    # If content changed, save file
    if ($content -ne $originalContent) {
        Set-Content $file.FullName -Value $content -Encoding UTF8 -NoNewline
        $totalFiles++
        Write-Host "Updated: $($file.FullName.Replace($PSScriptRoot, '..'))" -ForegroundColor Cyan
        if ($fileReplacements -gt 0) {
            Write-Host "  Replaced $fileReplacements instances" -ForegroundColor Gray
            $totalReplacements += $fileReplacements
        }
    }
}

Write-Host "`nDone!" -ForegroundColor Green
Write-Host "Updated $totalFiles files" -ForegroundColor Yellow
if ($totalReplacements -gt 0) {
    Write-Host "Replaced $totalReplacements instances" -ForegroundColor Yellow
}
