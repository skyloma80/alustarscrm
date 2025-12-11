# Cloudflare Pages 部署指南

## 📦 部署步骤

### 1. 推送代码到 GitHub

```bash
git add .
git commit -m "准备部署到 Cloudflare Pages"
git push origin main
```

### 2. 创建 Cloudflare Pages 项目

1. 登录 **Cloudflare Dashboard**: https://dash.cloudflare.com/
2. 点击左侧 **Workers & Pages**
3. 点击 **Create application** → **Pages** → **Connect to Git**
4. 选择 **GitHub**，授权访问仓库
5. 选择你的仓库 `AlustarsCRM`

### 3. 配置构建设置

**项目设置**：
- **Framework preset**: `Next.js (Static HTML Export)` 或 `Next.js`
- **Build command**: `npm run build`
- **Build output directory**: `.next` 或留空（自动检测）
- **Root directory**: `/`（如果是根目录）

**⚠️ 重要**：如果构建失败，尝试以下配置：
- Build command: `npx next build`
- Node version: `20` 或 `18`

### 4. 配置环境变量

点击 **Environment variables** → **Add variable**，添加以下变量：

```bash
# Supabase 配置
NEXT_PUBLIC_SUPABASE_URL=https://bqdihfhjqjfvmzbhkvub.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxZGloZmhqcWpmdm16YmhrdnViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU0NDc5NzAsImV4cCI6MjA4MTAyMzk3MH0.LFC3HmsdvasCqqp6x7UWLOLsPQ5I8MtJKPbY1tSRKEM
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxZGloZmhqcWpmdm16YmhrdnViIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NTQ0Nzk3MCwiZXhwIjoyMDgxMDIzOTcwfQ._7ZODgu2Ygy-lhZkiOY_Yep83A0bkw57zwULOgEqVDw
```

**可选环境变量**（生产环境建议关闭）：
```bash
# 调试模式（生产环境设为 false）
NEXT_PUBLIC_SUPABASE_DEBUG=false
```

### 5. 部署

点击 **Save and Deploy**，等待构建完成（约 3-5 分钟）

### 6. 访问站点

部署成功后，Cloudflare 会提供一个 URL：
```
https://your-project.pages.dev
```

## 🔧 常见问题

### 问题 1: 构建失败 "Cannot find module"

**解决方案**：添加构建缓存环境变量
```bash
NODE_VERSION=20
NPM_FLAGS=--legacy-peer-deps
```

### 问题 2: Next.js API Routes 不工作

**原因**：Cloudflare Pages 不支持 Next.js API Routes（需要 Node.js 运行时）

**解决方案**：
- **方案 A**: 使用 Cloudflare Workers（推荐）
- **方案 B**: API Routes 改为 Supabase Edge Functions
- **方案 C**: 使用 Vercel 部署（原生支持 API Routes）

### 问题 3: 环境变量不生效

**解决方案**：
1. 确认变量名以 `NEXT_PUBLIC_` 开头（客户端访问）
2. 重新部署项目（Settings → Deployments → Retry deployment）

### 问题 4: Puppeteer 不工作（PDF 生成）

**原因**：Cloudflare Pages 不支持 Puppeteer

**解决方案**：
- PDF 生成功能改为客户端实现（jsPDF、react-pdf）
- 或使用外部 PDF API 服务

## 📊 部署后检查清单

- [ ] 站点可访问
- [ ] 登录功能正常
- [ ] Supabase 数据库连接正常
- [ ] 图片/文件上传正常
- [ ] 页面路由正常

## 🚀 自动部署

**配置完成后**：
- 每次 `git push` 到 `main` 分支，Cloudflare 会自动构建和部署
- 可在 Dashboard 查看部署历史和日志

## 🔗 有用链接

- Cloudflare Dashboard: https://dash.cloudflare.com/
- Cloudflare Pages 文档: https://developers.cloudflare.com/pages/
- Next.js + Cloudflare: https://developers.cloudflare.com/pages/framework-guides/nextjs/

## ⚠️ 限制说明

**Cloudflare Pages 限制**：
- ❌ 不支持 Node.js API Routes（除非使用 Workers）
- ❌ 不支持 Puppeteer/Chromium（无法生成 PDF）
- ✅ 支持静态页面
- ✅ 支持客户端 JavaScript
- ✅ 支持 SSG（Static Site Generation）

**如需完整功能，推荐使用**：
- **Vercel**（完美支持 Next.js）
- **Railway**（支持 Docker）
- **自建服务器**
