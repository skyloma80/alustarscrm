# 根目录清理方案

## 📊 当前状态

根目录有 **87 个文件/文件夹**，包括：
- 43 个 Markdown 文档
- 10 个 SQL 文件
- 1 个 68MB 的 cloudflared.exe
- 各种配置文件

---

## ✅ 必须保留的文件（源文件）

### 核心配置文件
```
✅ package.json              - 项目依赖配置
✅ package-lock.json         - 依赖锁定
✅ yarn.lock                 - Yarn 依赖锁定
✅ tsconfig.json             - TypeScript 配置
✅ next.config.mjs           - Next.js 配置
✅ tailwind.config.ts        - Tailwind CSS 配置
✅ postcss.config.mjs        - PostCSS 配置
✅ components.json           - shadcn/ui 配置
✅ middleware.ts             - Next.js 中间件
✅ next-env.d.ts             - Next.js 类型定义
```

### 环境和版本控制
```
✅ .env.local                - 本地环境变量（不提交Git）
✅ .env.example              - 环境变量示例
✅ .gitignore                - Git 忽略规则
✅ readme.md                 - 项目说明
```

### 源代码目录
```
✅ app/                      - Next.js 页面和API
✅ components/               - React 组件
✅ lib/                      - 工具库
✅ hooks/                    - React Hooks
✅ types/                    - TypeScript 类型
✅ styles/                   - 样式文件
✅ public/                   - 静态资源
✅ supabase/                 - 数据库迁移和配置
```

---

## 📁 可以移动的文件

### 1. 开发文档 → `docs/history/`

移动所有开发过程记录：

```
❓ BUILD_SUCCESS.md
❓ CLEANUP_CUSTOMS_DOCUMENTS.md
❓ CLEANUP_REPORT.md
❓ COMPARISON_QUOTATION_PDF_VS_RECEIPT.md
❓ DATABASE_ERROR_FIX_GUIDE.md
❓ DOCUMENT_INTEGRATION_WITH_PO.md
❓ FIX_404_ERROR.md
❓ FIX_FILES_CATEGORY.md
❓ FIX_PO_CLICK_ISSUE.md
❓ IMPLEMENTATION_COMPLETE.md
❓ MIGRATION_RENUMBER_PLAN.md
❓ MIGRATION_TO_CONSTANTS_COMPLETE.md
❓ NEXTJS15_PARAMS_FIX.md
❓ PARAMS_FIX_COMPLETE.md
❓ PAYMENT_RECEIPT_UPLOAD.md
❓ PORTS_REFACTORING_PLAN.md
❓ PURCHASE_ORDER_DETAIL_ENHANCEMENT.md
❓ PURCHASE_ORDER_PAYMENT_IMPLEMENTATION_COMPLETE.md
❓ PURCHASE_ORDER_PAYMENT_PROPOSAL.md
❓ PURCHASE_ORDER_TROUBLESHOOTING.md
❓ QUOTATION_TO_ORDER_COST_FIX.md
❓ RECEIPT_FILE_INTEGRATION_COMPLETE.md
❓ RECEIPT_FILE_INTEGRATION_PLAN.md
❓ RECEIPT_UPLOAD_IMPROVEMENT_COMPLETE.md
❓ RECEIPT_VERIFICATION_FIX.md
❓ RECOVERY_GUIDE.md
❓ SESSION_SUMMARY_TASK_INTEGRATION.md
❓ SHIPMENT_CONFIG_MIGRATION.md
❓ SHIPMENT_CONFIG_OPTIMIZATION.md
❓ SHIPMENT_MANAGEMENT_COMPLETE.md
❓ SHIPMENT_PAGE_OPTIMIZATION.md
❓ SHIPMENT_PAGE_OPTIMIZATION_TODO.md
❓ TABLE_USAGE_REPORT.md
❓ TASK_AUTO_GENERATION_INTEGRATION_COMPLETE.md
❓ TASK_AUTO_GENERATION_TEST_GUIDE.md
❓ TASK_MANAGEMENT_IMPLEMENTATION.md
❓ TEST_CHECKLIST.md
❓ UNUSED_TABLES_SUMMARY.md
❓ URGENT_FIX_STEPS.md
❓ URL_OPTIMIZATION_PROPOSAL.md
```

### 2. 配置指南 → 保留在根目录（最近创建的）

```
✅ CLOUDFLARE_SETUP.md       - Cloudflare 配置指南（刚创建）
✅ DOMAIN_SETUP.md           - 域名配置指南（刚创建）
```

### 3. SQL 调试脚本 → `scripts/debug/`

```
❓ clean_migration_records.sql
❓ debug-currency.sql
❓ debug-query.sql
❓ diagnose_database.sql
❓ fix_smtp_config.sql
❓ fix_smtp_en.sql
❓ quick_verify.sql
❓ verify_config.sql
❓ verify_migration_50.sql
❓ verify_po_features.sql
```

### 4. Cloudflare Tunnel → `tools/cloudflare/`

```
❓ cloudflared.exe           - Cloudflare Tunnel 客户端（68MB）
❓ cloudflared-output.txt    - 日志文件
```

---

## 🗑️ 可以删除的文件

### 编译产物（可重新生成）
```
❌ tsconfig.tsbuildinfo      - TypeScript 编译缓存
❌ .next/                     - Next.js 编译输出（每次构建都会重新生成）
```

### 备份文件（已有完整备份）
```
❌ backups/                   - 如果已有其他备份，可以删除旧的
```

---

## 🚀 执行清理

### 自动清理脚本

运行以下 PowerShell 脚本：

```powershell
# 创建目录结构
New-Item -ItemType Directory -Force -Path "docs\history"
New-Item -ItemType Directory -Force -Path "scripts\debug"
New-Item -ItemType Directory -Force -Path "tools\cloudflare"

# 移动开发文档
Move-Item -Path "BUILD_SUCCESS.md" -Destination "docs\history\"
Move-Item -Path "CLEANUP_*.md" -Destination "docs\history\"
Move-Item -Path "FIX_*.md" -Destination "docs\history\"
Move-Item -Path "IMPLEMENTATION_*.md" -Destination "docs\history\"
Move-Item -Path "MIGRATION_*.md" -Destination "docs\history\"
Move-Item -Path "NEXTJS15_*.md" -Destination "docs\history\"
Move-Item -Path "PARAMS_*.md" -Destination "docs\history\"
Move-Item -Path "PAYMENT_*.md" -Destination "docs\history\"
Move-Item -Path "PORTS_*.md" -Destination "docs\history\"
Move-Item -Path "PURCHASE_ORDER_*.md" -Destination "docs\history\"
Move-Item -Path "QUOTATION_*.md" -Destination "docs\history\"
Move-Item -Path "RECEIPT_*.md" -Destination "docs\history\"
Move-Item -Path "RECOVERY_*.md" -Destination "docs\history\"
Move-Item -Path "SESSION_*.md" -Destination "docs\history\"
Move-Item -Path "SHIPMENT_*.md" -Destination "docs\history\"
Move-Item -Path "TABLE_*.md" -Destination "docs\history\"
Move-Item -Path "TASK_*.md" -Destination "docs\history\"
Move-Item -Path "TEST_*.md" -Destination "docs\history\"
Move-Item -Path "UNUSED_*.md" -Destination "docs\history\"
Move-Item -Path "URGENT_*.md" -Destination "docs\history\"
Move-Item -Path "URL_*.md" -Destination "docs\history\"
Move-Item -Path "COMPARISON_*.md" -Destination "docs\history\"
Move-Item -Path "DOCUMENT_*.md" -Destination "docs\history\"
Move-Item -Path "DATABASE_ERROR_FIX_GUIDE.md" -Destination "docs\history\"

# 移动 SQL 脚本
Move-Item -Path "*.sql" -Destination "scripts\debug\"

# 移动 Cloudflare 工具
Move-Item -Path "cloudflared*" -Destination "tools\cloudflare\"

# 删除编译缓存
Remove-Item -Force "tsconfig.tsbuildinfo" -ErrorAction SilentlyContinue

Write-Host "✅ 清理完成！"
```

---

## 📂 清理后的根目录结构

```
AlustarsCRM/
├── 📝 配置文件
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.mjs
│   ├── tailwind.config.ts
│   └── ...
├── 📄 文档
│   ├── readme.md              ← 项目主文档
│   ├── CLOUDFLARE_SETUP.md    ← 配置指南
│   └── DOMAIN_SETUP.md        ← 配置指南
├── 🔐 环境配置
│   ├── .env.local
│   ├── .env.example
│   └── .gitignore
├── 📁 源代码
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── hooks/
│   └── ...
├── 📚 docs/
│   ├── architecture/
│   ├── database/
│   ├── development/
│   └── history/              ← 移动到这里的开发记录
├── 🔧 scripts/
│   ├── backup-database.ps1
│   └── debug/                ← 移动到这里的SQL脚本
└── 🛠️ tools/
    └── cloudflare/           ← 移动到这里的工具
```

---

## 🎯 推荐的清理顺序

### 第1步：创建目录
```powershell
New-Item -ItemType Directory -Force -Path "docs\history"
New-Item -ItemType Directory -Force -Path "scripts\debug"
New-Item -ItemType Directory -Force -Path "tools\cloudflare"
```

### 第2步：移动文档（一次性）
```powershell
Get-ChildItem -Path . -Filter "*_*.md" | Move-Item -Destination "docs\history\"
Get-ChildItem -Path . -Filter "FIX_*.md" | Move-Item -Destination "docs\history\"
# ... 或者手动选择移动
```

### 第3步：移动SQL
```powershell
Get-ChildItem -Path . -Filter "*.sql" -Exclude "run-seeds*" | Move-Item -Destination "scripts\debug\"
```

### 第4步：移动工具
```powershell
Move-Item -Path "cloudflared*" -Destination "tools\cloudflare\"
```

### 第5步：清理缓存
```powershell
Remove-Item -Force "tsconfig.tsbuildinfo"
```

---

## ⚠️ 注意事项

### 不要删除的文件
- ✅ run-seeds.bat / run-seeds.ps1 - 数据库种子脚本
- ✅ backups/ - 数据库备份（除非有更新的备份）

### Git 提交建议
```bash
# 清理前创建备份分支
git checkout -b backup-before-cleanup

# 提交当前状态
git add .
git commit -m "备份：清理前的状态"

# 切回主分支进行清理
git checkout main

# 清理后提交
git add .
git commit -m "清理：整理根目录，移动文档和脚本到对应目录"
```

---

## 📋 清理清单

- [ ] 创建新目录结构
- [ ] 移动开发文档到 `docs/history/`
- [ ] 移动 SQL 脚本到 `scripts/debug/`
- [ ] 移动 Cloudflare 工具到 `tools/cloudflare/`
- [ ] 删除编译缓存
- [ ] 更新 .gitignore
- [ ] Git 提交
- [ ] 验证应用仍然正常运行

---

## ✅ 清理后的效果

**根目录只保留**：
- 核心配置文件（~10个）
- 主要文档（readme.md + 2个配置指南）
- 环境配置（.env.local, .gitignore）
- 源代码目录

**清爽度**：从 87 个 → 约 20 个文件/文件夹

---

需要我创建自动清理脚本吗？
