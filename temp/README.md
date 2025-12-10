# Supabase File Upload Demo - 完整中文支持版

这是一个基于 Next.js 和 Supabase 的文件上传演示应用，**完美支持中文文件名和目录名**。项目，支持本地开发环境。

## 功能特性

- ✨ 文件上传（支持拖拽和点击选择）
- 📁 文件列表展示
- ⬇️ 文件下载
- 🗑️ 文件删除
- 📊 上传进度显示
- 🎨 现代化 UI（使用 shadcn/ui）
- 🔄 实时更新
- 🎯 完整的 TypeScript 支持

## 技术栈

- **前端框架**: Next.js 15 (App Router)
- **UI 组件**: shadcn/ui + Radix UI
- **样式**: Tailwind CSS
- **图标**: Lucide React
- **后端**: Supabase (本地开发)
- **语言**: TypeScript 5+

## 环境要求

- Node.js 18+
- npm 或 yarn
- Supabase CLI

## 安装 Supabase CLI

### Windows
```bash
# 使用 npm
npm install -g supabase

# 或使用 Scoop
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase
```

### macOS
```bash
brew install supabase/tap/supabase
```

### Linux
```bash
npm install -g supabase
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动 Supabase 本地服务

```bash
npm run supabase:start
```

首次运行会下载 Docker 镜像，需要一些时间。启动成功后，你会看到以下信息：

```
Started supabase local development setup.

         API URL: http://127.0.0.1:54321
          DB URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres
      Studio URL: http://127.0.0.1:54323
    Inbucket URL: http://127.0.0.1:54324
        anon key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
service_role key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. 创建 Storage Bucket

访问 Supabase Studio: http://127.0.0.1:54323

1. 点击左侧菜单的 "Storage"
2. 点击 "New bucket"
3. Bucket 名称填写: `uploads`
4. 勾选 "Public bucket"
5. 点击 "Create bucket"

### 4. 配置 Storage 策略

在 Supabase Studio 中：

1. 选择 `uploads` bucket
2. 点击 "Policies" 标签
3. 添加以下策略：

**允许公开读取**:
- Policy name: `Public Access`
- Allowed operation: `SELECT`
- Policy definition: `true`

**允许公开上传**:
- Policy name: `Public Upload`

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

## 📚 集成到其他项目

### 方式一：复制核心组件

1. **复制文件**：
```
components/
  ├── file-upload.tsx    # 文件上传组件
  └── file-list.tsx      # 文件列表组件
lib/
  └── supabase.ts        # Supabase 客户端配置
│   └── seed.sql          # 初始化 SQL
├── .env.local            # 环境变量
├── package.json          # 项目依赖
├── tsconfig.json         # TypeScript 配置
└── tailwind.config.ts    # Tailwind CSS 配置
```

## 功能说明

### 文件上传

- 支持多文件上传
- 支持拖拽上传
- 实时显示上传进度
- 自动刷新文件列表

### 文件管理

- 显示文件名、大小和创建时间
- 支持文件下载
- 支持文件删除
- 响应式设计，适配各种设备

## 常见问题

### 1. Supabase CLI 启动失败

确保已安装 Docker 并且 Docker 正在运行。

### 2. 上传文件失败

检查：
- Supabase 本地服务是否正在运行
- Storage bucket `uploads` 是否已创建
- Storage 策略是否已正确配置

### 3. 无法访问文件

确保 bucket 设置为 public 或者已配置正确的访问策略。

## 部署到生产环境

### 1. 创建 Supabase 项目

访问 https://supabase.com/ 创建一个新项目。

### 2. 创建 Storage Bucket

在项目的 Storage 中创建 `uploads` bucket 并配置相同的策略。

### 3. 更新环境变量

将 `.env.local` 中的 URL 和密钥替换为你的生产环境凭证：

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. 部署到 Vercel

```bash
# 安装 Vercel CLI
npm install -g vercel

# 部署
vercel
```

## 许可证

MIT

## 相关链接

- [Next.js 文档](https://nextjs.org/docs)
- [Supabase 文档](https://supabase.com/docs)
- [shadcn/ui 文档](https://ui.shadcn.com/)
- [Tailwind CSS 文档](https://tailwindcss.com/docs)
