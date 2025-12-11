# ✅ Cloudflare Pages 部署就绪

## 已完成的优化

### 1. PDF 打印功能优化 ✅

**文件**: `app/api/purchase-orders/[id]/pdf/route.ts`

#### 优化内容：
- ✅ **A4 纸张适配**：`@page { size: A4; margin: 15mm 10mm; }`
- ✅ **打印样式优化**：`@media print` 媒体查询
- ✅ **保留背景色**：`print-color-adjust: exact`
- ✅ **智能分页**：避免表格跨页断裂
- ✅ **字体优化**：打印时字体 10pt
- ✅ **表头重复**：`thead { display: table-header-group; }`
- ✅ **优化提示**：添加详细的打印操作说明

### 2. 移除 Puppeteer 依赖 ✅

**原因**: Cloudflare Pages 不支持 Node.js 运行时和 Puppeteer

**修改文件**: `app/purchase-orders/[id]/page.tsx`

- ❌ 移除：`handleDownloadPDF` 函数
- ❌ 移除：下载 API 调用 `/api/purchase-orders/[id]/download`
- ❌ 移除：DropdownMenu 组件（Download, ChevronDown 图标）
- ✅ 保留：`handlePrintPDF` 函数（浏览器原生打印）
- ✅ 简化：单个"打印 / 保存PDF"按钮

### 3. 用户体验

**使用方式**：
1. 点击"打印 / 保存PDF"按钮
2. 浏览器自动打开打印预览页面
3. 在打印对话框中：
   - 目标打印机：选择"另存为PDF"
   - 纸张大小：A4
   - 边距：默认
   - 背景图形：开启
4. 点击"保存"即可下载 PDF

## 🚀 部署清单

### 步骤 1：推送代码到 GitHub

```bash
git add .
git commit -m "优化 PDF 打印样式，适配 Cloudflare Pages"
git push origin main
```

### 步骤 2：在 Cloudflare 配置

1. **登录 Cloudflare**
   ```
   https://dash.cloudflare.com/
   ```

2. **连接 GitHub**
   - Workers & Pages → Create → Pages
   - Connect to Git → 选择仓库

3. **构建配置**
   - Framework preset: `Next.js`
   - Build command: `npm run build`
   - Build output directory: `.next`

4. **环境变量**（重要！）

   在 Settings → Environment variables 中添加：

   | 变量名 | 值 |
   |--------|-----|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://bqdihfhjqjfvmzbhkvub.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGc...` (完整密钥在 `.cloudflare/env-variables.txt`) |
   | `SUPABASE_SERVICE_ROLE_KEY` | `eyJhbGc...` (完整密钥在 `.cloudflare/env-variables.txt`) |
   | `NODE_VERSION` | `20` |
   | `NEXT_PUBLIC_SUPABASE_DEBUG` | `false` |

5. **触发部署**
   - Save and Deploy
   - 等待 3-5 分钟

### 步骤 3：验证

部署成功后访问：`https://alustars-crm.pages.dev`

测试功能：
- ✅ 登录
- ✅ 查看采购订单
- ✅ 点击"打印 / 保存PDF"
- ✅ 验证 PDF 排版

## 📋 兼容性说明

### ✅ 支持的功能

- 所有页面和表单
- Supabase 数据库操作
- 文件上传（Supabase Storage）
- 客户端功能
- **PDF 打印预览**（浏览器原生）

### ❌ 不支持的功能

- ~~Puppeteer PDF 下载~~（已移除）
- ~~自动保存到网盘~~（需要 Puppeteer）

### 🔄 替代方案

如果需要自动 PDF 生成和网盘保存功能：
1. 部署到 **Railway**（推荐，国内可访问）
2. 部署到 **Render**（免费套餐）
3. 使用外部 PDF 服务（如 PDFShift API）

## 📄 相关文件

- ✅ `app/api/purchase-orders/[id]/pdf/route.ts` - 已优化
- ✅ `app/purchase-orders/[id]/page.tsx` - 已简化
- ✅ `.cloudflare/env-variables.txt` - 环境变量清单
- ✅ `wrangler.toml` - Cloudflare 配置
- ✅ `docs/PRINT_PDF_OPTIMIZATION.md` - 优化文档

## 🎯 下一步

1. 提交代码到 GitHub
2. 在 Cloudflare 配置项目
3. 添加环境变量
4. 触发部署
5. 测试功能

需要帮助配置环境变量吗？
