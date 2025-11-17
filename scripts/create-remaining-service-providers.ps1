# 批量创建剩余服务商页面
# 使用方法: 在项目根目录运行 .\scripts\create-remaining-service-providers.ps1

Write-Host "开始创建剩余服务商页面..." -ForegroundColor Green

# 1. 创建保险公司目录
Write-Host "`n[1/4] 创建保险公司..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "app\service-providers\insurance\new" | Out-Null
New-Item -ItemType Directory -Force -Path "app\service-providers\insurance\__id__" | Out-Null
New-Item -ItemType Directory -Force -Path "app\service-providers\insurance\__id__\edit" | Out-Null

# 复制文件
Copy-Item "app\service-providers\inspection\page.tsx" "app\service-providers\insurance\page.tsx"
Copy-Item "app\service-providers\inspection\new\page.tsx" "app\service-providers\insurance\new\page.tsx"
Copy-Item "app\service-providers\inspection\__id__\page.tsx" "app\service-providers\insurance\__id__\page.tsx"

# 替换内容
$files = @(
    "app\service-providers\insurance\page.tsx",
    "app\service-providers\insurance\new\page.tsx",
    "app\service-providers\insurance\__id__\page.tsx"
)

foreach ($file in $files) {
    $content = Get-Content $file -Encoding UTF8
    $content = $content -replace 'inspection_agencies','insurance_companies'
    $content = $content -replace 'InspectionAgency','InsuranceCompany'
    $content = $content -replace 'agency','company'
    $content = $content -replace 'agency_name','company_name'
    $content = $content -replace 'agency_code','company_code'
    $content = $content -replace 'ClipboardCheck','Shield'
    $content = $content -replace '质检机构','保险公司'
    $content = $content -replace '/inspection','/ insurance'
    $content = $content -replace 'inspection_types','insurance_types'
    $content = $content -replace 'certifications','coverage_types'
    $content = $content -replace 'pass_rate','claim_settlement_rate'
    $content = $content -replace 'total_inspections','total_policies'
    Set-Content $file -Value $content -Encoding UTF8
}

Write-Host "✓ 保险公司页面创建完成" -ForegroundColor Green

# 2. 创建报关行
Write-Host "`n[2/4] 创建报关行..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "app\service-providers\customs\new" | Out-Null
New-Item -ItemType Directory -Force -Path "app\service-providers\customs\__id__" | Out-Null
New-Item -ItemType Directory -Force -Path "app\service-providers\customs\__id__\edit" | Out-Null

Copy-Item "app\service-providers\inspection\page.tsx" "app\service-providers\customs\page.tsx"
Copy-Item "app\service-providers\inspection\new\page.tsx" "app\service-providers\customs\new\page.tsx"
Copy-Item "app\service-providers\inspection\__id__\page.tsx" "app\service-providers\customs\__id__\page.tsx"

$files = @(
    "app\service-providers\customs\page.tsx",
    "app\service-providers\customs\new\page.tsx",
    "app\service-providers\customs\__id__\page.tsx"
)

foreach ($file in $files) {
    $content = Get-Content $file -Encoding UTF8
    $content = $content -replace 'inspection_agencies','customs_brokers'
    $content = $content -replace 'InspectionAgency','CustomsBroker'
    $content = $content -replace 'agency','broker'
    $content = $content -replace 'agency_name','broker_name'
    $content = $content -replace 'agency_code','broker_code'
    $content = $content -replace 'ClipboardCheck','Anchor'
    $content = $content -replace '质检机构','报关行'
    $content = $content -replace '/inspection','/customs'
    $content = $content -replace 'inspection_types','service_types'
    $content = $content -replace 'pass_rate','clearance_time_avg'
    $content = $content -replace 'total_inspections','total_declarations'
    Set-Content $file -Value $content -Encoding UTF8
}

Write-Host "✓ 报关行页面创建完成" -ForegroundColor Green

# 3. 创建国际货代
Write-Host "`n[3/4] 创建国际货代..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "app\service-providers\freight\new" | Out-Null
New-Item -ItemType Directory -Force -Path "app\service-providers\freight\__id__" | Out-Null
New-Item -ItemType Directory -Force -Path "app\service-providers\freight\__id__\edit" | Out-Null

Copy-Item "app\service-providers\logistics\page.tsx" "app\service-providers\freight\page.tsx"
Copy-Item "app\service-providers\logistics\new\page.tsx" "app\service-providers\freight\new\page.tsx"
Copy-Item "app\service-providers\logistics\__id__\page.tsx" "app\service-providers\freight\__id__\page.tsx"

$files = @(
    "app\service-providers\freight\page.tsx",
    "app\service-providers\freight\new\page.tsx",
    "app\service-providers\freight\__id__\page.tsx"
)

foreach ($file in $files) {
    $content = Get-Content $file -Encoding UTF8
    $content = $content -replace 'logistics_providers','freight_forwarders'
    $content = $content -replace 'LogisticsProvider','FreightForwarder'
    $content = $content -replace 'provider','forwarder'
    $content = $content -replace 'Truck','Plane'
    $content = $content -replace '物流服务商','国际货代'
    $content = $content -replace '/logistics','/freight'
    Set-Content $file -Value $content -Encoding UTF8
}

Write-Host "✓ 国际货代页面创建完成" -ForegroundColor Green

# 4. 重命名[id]目录
Write-Host "`n[4/4] 重命名目录..." -ForegroundColor Yellow
Rename-Item "app\service-providers\insurance\__id__" "[id]" -Force
Rename-Item "app\service-providers\customs\__id__" "[id]" -Force
Rename-Item "app\service-providers\freight\__id__" "[id]" -Force

Write-Host "`n✅ 所有服务商页面创建完成！" -ForegroundColor Green
Write-Host "`n📝 剩余工作：" -ForegroundColor Cyan
Write-Host "  1. 手动创建编辑页面（复制new/page.tsx修改即可）" -ForegroundColor White
Write-Host "  2. 调整特殊字段以匹配数据库表结构" -ForegroundColor White
Write-Host "  3. 测试所有页面功能" -ForegroundColor White
