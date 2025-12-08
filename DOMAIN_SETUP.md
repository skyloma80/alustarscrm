# 固定域名配置指南

## 🎯 目标

- Next.js 应用：`https://你的域名.com`
- Supabase API：`https://你的域名.com/supabase/*`
- 文件存储：`https://你的域名.com/supabase/storage/v1/*`

统一在同一个域名下，避免 CORS 问题。

---

## ✅ 已完成配置

### 1. Next.js Rewrites

**文件**: `next.config.mjs`

```javascript
async rewrites() {
  return [
    {
      source: '/supabase/:path*',
      destination: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/:path*`,
    },
  ]
}
```

**效果**：
- 访问：`https://你的域名.com/supabase/rest/v1/files`
- 实际请求：`http://localhost:54321/rest/v1/files`（本地开发）
- 或：`https://你的项目.supabase.co/rest/v1/files`（生产环境）

---

## 🔧 配置步骤

### 步骤 1：配置环境变量

创建或修改 `.env.local`：

```bash
# 开发环境 - 使用相对路径
NEXT_PUBLIC_SUPABASE_URL=/supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的_anon_key

# 或者使用固定域名（推荐）
# NEXT_PUBLIC_SUPABASE_URL=https://你的域名.com/supabase
```

### 步骤 2：重启服务器

```bash
# Ctrl+C 停止
yarn dev
```

### 步骤 3：配置自定义域名（可选）

#### 开发环境

编辑 `C:\Windows\System32\drivers\etc\hosts`（需要管理员权限）：

```
127.0.0.1  mycrm.local
```

然后访问：`http://mycrm.local:3000`

#### 生产环境

1. **购买域名**（如 `yourcrm.com`）
2. **配置 DNS**：
   ```
   A    @    指向你的服务器IP
   CNAME  www  指向 @
   ```
3. **配置 SSL 证书**（使用 Let's Encrypt）
4. **部署到 Vercel/Netlify**（自动配置域名和SSL）

---

## 🌐 方案对比

### 方案 A：相对路径（当前）✅

```bash
NEXT_PUBLIC_SUPABASE_URL=/supabase
```

**优势**：
- ✅ 无需配置固定域名
- ✅ 开发/生产环境自动适配
- ✅ 避免 CORS 问题
- ✅ Cookie 共享

**URL 示例**：
- 应用：`https://yourcrm.com`
- API：`https://yourcrm.com/supabase/rest/v1/*`
- 存储：`https://yourcrm.com/supabase/storage/v1/*`

---

### 方案 B：固定域名

```bash
NEXT_PUBLIC_SUPABASE_URL=https://api.yourcrm.com
```

**优势**：
- ✅ API 独立子域名
- ✅ 更好的负载均衡
- ✅ 可单独扩展 API

**需要额外配置**：
- DNS：`api.yourcrm.com` CNAME 到 Supabase
- CORS：配置允许 `https://yourcrm.com`

---

## 📝 推荐配置

### 开发环境

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=/supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的_key
```

访问：`http://localhost:3000`

### 生产环境

#### 选项 1：同域名（推荐）

```bash
# .env.production
NEXT_PUBLIC_SUPABASE_URL=/supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的_key
```

部署到：`https://yourcrm.com`

#### 选项 2：子域名

```bash
# .env.production
NEXT_PUBLIC_SUPABASE_URL=https://api.yourcrm.com
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的_key
```

需要配置：
- DNS：`api.yourcrm.com` → Supabase 项目
- 或使用 Supabase 自定义域名功能

---

## 🔍 验证配置

### 1. 检查 API 请求

打开浏览器控制台 → Network：

```
✅ 正确：https://yourcrm.com/supabase/rest/v1/files
❌ 错误：http://localhost:54321/rest/v1/files（跨域）
```

### 2. 测试文件预览

```
✅ 正确：https://yourcrm.com/api/files/123/view
✅ 代理：https://yourcrm.com/supabase/storage/v1/object/documents/file.pdf
```

### 3. 检查 Cookie

浏览器开发工具 → Application → Cookies：

```
✅ 应该看到：sb-xxx-auth-token
✅ 域名：yourcrm.com（不是 supabase.co）
```

---

## 🚀 部署到生产环境

### Vercel（推荐）

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 登录
vercel login

# 3. 部署
vercel

# 4. 配置自定义域名
vercel domains add yourcrm.com
```

自动配置：
- ✅ HTTPS/SSL
- ✅ CDN
- ✅ 自动构建
- ✅ 环境变量

### Nginx 反向代理

```nginx
server {
    listen 80;
    server_name yourcrm.com;

    # Next.js 应用
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Supabase API 代理
    location /supabase/ {
        proxy_pass https://你的项目.supabase.co/;
        proxy_set_header Host 你的项目.supabase.co;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## ⚠️ 注意事项

### 1. 环境变量

确保 `.env.local` 不被提交到 Git：

```bash
# .gitignore
.env.local
.env.*.local
```

### 2. Supabase RLS

确保 Row Level Security (RLS) 已启用：

```sql
-- 检查 RLS 状态
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- 启用 RLS
ALTER TABLE files ENABLE ROW LEVEL SECURITY;
```

### 3. CORS 配置

如果使用子域名，需要在 Supabase Dashboard 配置 CORS：

```
Settings → API → CORS
添加：https://yourcrm.com
```

---

## 🐛 故障排除

### 问题 1：404 Not Found

```bash
# 检查环境变量
echo $NEXT_PUBLIC_SUPABASE_URL

# 应该是：
/supabase  # 或
https://yourcrm.com/supabase
```

### 问题 2：CORS 错误

```bash
# 确认使用相对路径
NEXT_PUBLIC_SUPABASE_URL=/supabase
```

### 问题 3：认证失败

```bash
# 检查 Cookie 域名
浏览器 → F12 → Application → Cookies
域名应该匹配你的应用域名
```

---

## 📚 相关文档

- [Next.js Rewrites](https://nextjs.org/docs/api-reference/next.config.js/rewrites)
- [Supabase Custom Domains](https://supabase.com/docs/guides/platform/custom-domains)
- [Vercel Custom Domains](https://vercel.com/docs/concepts/projects/custom-domains)

---

## ✅ 总结

**推荐配置**：

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=/supabase
```

**优势**：
- ✅ 同域名，无 CORS
- ✅ Cookie 共享
- ✅ 简化配置
- ✅ 开发/生产一致

**现在重启服务器测试吧！** 🚀
