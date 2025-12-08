# Cloudflare 固定域名配置指南

## 🎯 目标

通过 Cloudflare 实现：
- ✅ 固定域名访问（如 `crm.yourdomain.com`）
- ✅ 自动 HTTPS/SSL
- ✅ 全球 CDN 加速
- ✅ DDoS 防护
- ✅ 缓存优化

---

## 📋 前置准备

### 1. 拥有域名

**选项 A：在 Cloudflare 购买域名**
- 访问：https://www.cloudflare.com/products/registrar/
- 价格：通常比其他域名商便宜
- 优势：自动集成，无需配置 DNS

**选项 B：从其他域名商转移**
- 支持：GoDaddy、阿里云、腾讯云等
- 步骤：在 Cloudflare 添加站点 → 更改域名 DNS 服务器

### 2. 服务器公网 IP

需要一个公网 IP 地址，用于：
- 开发环境：可以使用内网穿透工具（见下文）
- 生产环境：云服务器（阿里云、腾讯云、AWS 等）

---

## 🚀 方案选择

### 方案 A：Cloudflare Tunnel（推荐 - 无需公网 IP）⭐

**优势**：
- ✅ 不需要公网 IP
- ✅ 自动 HTTPS
- ✅ 内网穿透
- ✅ 免费使用
- ✅ 最安全

**适合**：
- 本地开发环境
- 公司内网服务器
- 家庭网络服务器

---

### 方案 B：传统 DNS + 公网 IP

**优势**：
- ✅ 配置简单
- ✅ 性能最佳
- ✅ 完全控制

**适合**：
- 生产环境
- 云服务器
- VPS

---

## 🔧 方案 A：Cloudflare Tunnel 配置（推荐）

### 步骤 1：注册 Cloudflare 账号

1. 访问：https://dash.cloudflare.com/sign-up
2. 注册免费账号
3. 验证邮箱

### 步骤 2：添加域名到 Cloudflare

```bash
1. 登录 Cloudflare Dashboard
2. 点击 "Add a Site"
3. 输入你的域名（如 yourdomain.com）
4. 选择 Free 计划
5. Cloudflare 会扫描现有 DNS 记录
6. 点击 "Continue"
```

### 步骤 3：更改域名 DNS 服务器

Cloudflare 会提供两个 DNS 服务器地址，如：
```
ns1.cloudflare.com
ns2.cloudflare.com
```

**在你的域名注册商修改 DNS**：
- **阿里云**：域名管理 → DNS 修改 → 自定义 DNS
- **腾讯云**：域名管理 → DNS 服务器 → 修改
- **GoDaddy**：Domain Settings → Nameservers → Change

⏰ **等待 DNS 生效**（5分钟-48小时，通常10分钟）

### 步骤 4：安装 Cloudflare Tunnel（cloudflared）

#### Windows 安装

```powershell
# 下载 cloudflared
# 访问：https://github.com/cloudflare/cloudflared/releases
# 下载：cloudflared-windows-amd64.exe

# 重命名为 cloudflared.exe
# 移动到：C:\Windows\System32\

# 验证安装
cloudflared --version
```

#### 或使用 Chocolatey

```powershell
# 安装 Chocolatey（如果没有）
Set-ExecutionPolicy Bypass -Scope Process -Force
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# 安装 cloudflared
choco install cloudflared
```

### 步骤 5：登录 Cloudflare

```powershell
# 登录（会打开浏览器）
cloudflared tunnel login
```

这会创建一个证书文件：`C:\Users\你的用户名\.cloudflared\cert.pem`

### 步骤 6：创建 Tunnel

```powershell
# 创建名为 "crm-tunnel" 的隧道
cloudflared tunnel create crm-tunnel

# 记录输出的 Tunnel ID（如：a1b2c3d4-e5f6-7890-abcd-ef1234567890）
```

### 步骤 7：配置 Tunnel

创建配置文件：`C:\Users\你的用户名\.cloudflared\config.yml`

```yaml
tunnel: a1b2c3d4-e5f6-7890-abcd-ef1234567890  # 你的 Tunnel ID
credentials-file: C:\Users\你的用户名\.cloudflared\a1b2c3d4-e5f6-7890-abcd-ef1234567890.json

ingress:
  # CRM 主应用
  - hostname: crm.yourdomain.com
    service: http://localhost:3000
  
  # Supabase 本地实例（可选）
  - hostname: api.yourdomain.com
    service: http://localhost:54321
  
  # 必须有这个默认规则
  - service: http_status:404
```

### 步骤 8：配置 DNS 路由

```powershell
# 将域名路由到 Tunnel
cloudflared tunnel route dns crm-tunnel crm.yourdomain.com
cloudflared tunnel route dns crm-tunnel api.yourdomain.com
```

### 步骤 9：启动 Tunnel

```powershell
# 方法 1：临时运行（测试用）
cloudflared tunnel run crm-tunnel

# 方法 2：安装为 Windows 服务（推荐）
cloudflared service install
cloudflared service start

# 查看状态
cloudflared service status
```

### 步骤 10：验证配置

```bash
# 1. 启动 Next.js 应用
cd D:\AlustarsCRM
yarn dev

# 2. 访问你的域名
https://crm.yourdomain.com

# 应该看到你的 CRM 系统 ✅
```

---

## 🌐 方案 B：传统 DNS 配置（有公网 IP）

### 步骤 1：添加域名到 Cloudflare

同方案 A 的步骤 1-3

### 步骤 2：配置 DNS 记录

在 Cloudflare Dashboard → DNS → Records：

```
类型    名称    内容（你的服务器IP）    代理状态
A       @       123.45.67.89           已代理（橙色云朵）
A       www     123.45.67.89           已代理（橙色云朵）
CNAME   crm     @                      已代理（橙色云朵）
CNAME   api     @                      已代理（橙色云朵）
```

### 步骤 3：配置服务器（Nginx）

在你的服务器上安装 Nginx：

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nginx

# 配置
sudo nano /etc/nginx/sites-available/crm
```

添加配置：

```nginx
server {
    listen 80;
    server_name crm.yourdomain.com;

    # Next.js 应用
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/crm /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 步骤 4：配置 SSL（自动）

Cloudflare 会自动提供 SSL 证书。

在 Cloudflare Dashboard：
```
SSL/TLS → Overview → 加密模式
选择：完全（推荐）或 完全（严格）
```

---

## ⚙️ 环境变量配置

### 本地开发（.env.local）

```bash
# 使用相对路径（通过 Next.js rewrites 代理）
NEXT_PUBLIC_SUPABASE_URL=/supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的密钥

# 或使用固定域名
# NEXT_PUBLIC_SUPABASE_URL=https://api.yourdomain.com
```

### 生产环境（.env.production）

```bash
# 固定域名
NEXT_PUBLIC_SUPABASE_URL=https://api.yourdomain.com
NEXT_PUBLIC_SUPABASE_ANON_KEY=生产环境密钥

# 如果 Supabase 也在同一域名
# NEXT_PUBLIC_SUPABASE_URL=/supabase
```

---

## 🎨 Cloudflare 优化配置

### 1. 页面规则（Page Rules）

在 Cloudflare Dashboard → Rules → Page Rules：

```
规则 1：缓存静态资源
URL: crm.yourdomain.com/_next/static/*
设置：
- 缓存级别：缓存所有内容
- 浏览器缓存 TTL：1个月
- 边缘缓存 TTL：1个月

规则 2：API 不缓存
URL: crm.yourdomain.com/api/*
设置：
- 缓存级别：绕过

规则 3：Supabase 不缓存
URL: crm.yourdomain.com/supabase/*
设置：
- 缓存级别：绕过
```

### 2. 速度优化

在 Speed → Optimization：

```
✅ Auto Minify：HTML, CSS, JavaScript
✅ Brotli 压缩
✅ Early Hints
✅ HTTP/2
✅ HTTP/3（QUIC）
```

### 3. 安全设置

在 Security → Settings：

```
✅ 安全级别：中等
✅ 启用质询通过检查
✅ 浏览器完整性检查
✅ 热链接保护
```

---

## 🔒 SSL/TLS 配置

### 推荐配置

```
SSL/TLS → Overview
加密模式：完全（严格）

SSL/TLS → Edge Certificates
✅ 始终使用 HTTPS
✅ HTTP Strict Transport Security (HSTS)
✅ 最小 TLS 版本：TLS 1.2
✅ Opportunistic Encryption
✅ TLS 1.3
```

---

## 📊 监控和日志

### Cloudflare Analytics

```
Analytics → Traffic
- 查看访问量
- 带宽使用
- 威胁分析
- 性能指标
```

### Tunnel 日志

```powershell
# 查看 Tunnel 日志
cloudflared tunnel info crm-tunnel

# 实时日志
cloudflared tunnel run crm-tunnel --loglevel debug
```

---

## 🐛 故障排除

### 问题 1：Tunnel 无法连接

```powershell
# 检查 Tunnel 状态
cloudflared tunnel list

# 删除并重新创建
cloudflared tunnel delete crm-tunnel
cloudflared tunnel create crm-tunnel
```

### 问题 2：DNS 未生效

```bash
# 检查 DNS 解析
nslookup crm.yourdomain.com

# 清除 DNS 缓存
ipconfig /flushdns
```

### 问题 3：502 Bad Gateway

```bash
# 确认本地服务运行
curl http://localhost:3000

# 检查 Tunnel 配置
cloudflared tunnel info crm-tunnel
```

### 问题 4：HTTPS 证书错误

```
Cloudflare Dashboard → SSL/TLS → Edge Certificates
检查：Universal SSL 证书状态
等待：可能需要几分钟生效
```

---

## 💡 高级功能

### Cloudflare Workers（可选）

使用 Workers 作为边缘计算和路由：

```javascript
// worker.js
export default {
  async fetch(request) {
    const url = new URL(request.url)
    
    // 路由到 Next.js
    if (url.pathname.startsWith('/api')) {
      return fetch(`https://your-backend.com${url.pathname}`)
    }
    
    // 默认路由
    return fetch(request)
  }
}
```

### Cloudflare Access（可选）

添加身份验证层：

```
Zero Trust → Access → Applications
创建应用程序 → 添加身份验证规则
```

---

## 📝 完整配置清单

### ✅ Cloudflare 配置

- [ ] 注册 Cloudflare 账号
- [ ] 添加域名
- [ ] 配置 DNS 记录或 Tunnel
- [ ] 配置 SSL/TLS
- [ ] 设置页面规则
- [ ] 启用速度优化

### ✅ 本地配置

- [ ] 安装 cloudflared（如使用 Tunnel）
- [ ] 创建 Tunnel 配置
- [ ] 更新环境变量
- [ ] 测试域名访问

### ✅ Next.js 配置

- [ ] `next.config.mjs` 添加 rewrites
- [ ] `.env.local` 更新 SUPABASE_URL
- [ ] 重启服务器

---

## 🎯 最终架构

```
用户浏览器
    ↓
Cloudflare CDN（全球节点）
    ↓
[Cloudflare Tunnel] 或 [公网服务器]
    ↓
Next.js 应用（localhost:3000）
    ↓
Supabase（通过 /supabase/* 代理）
```

**优势**：
- ✅ 全球加速
- ✅ 自动 HTTPS
- ✅ DDoS 防护
- ✅ 无需公网 IP（使用 Tunnel）
- ✅ 域名固定

---

## 🚀 快速开始

### 最简配置（3步）

```powershell
# 1. 安装 cloudflared
choco install cloudflared

# 2. 登录
cloudflared tunnel login

# 3. 创建 Tunnel
cloudflared tunnel create crm-tunnel

# 4. 配置并运行
# 编辑 config.yml（见上文）
cloudflared tunnel run crm-tunnel

# 5. 访问域名
# https://crm.yourdomain.com
```

---

## 📚 相关资源

- [Cloudflare Tunnel 文档](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)
- [Cloudflare DNS 文档](https://developers.cloudflare.com/dns/)
- [Next.js 部署指南](https://nextjs.org/docs/deployment)
- [Supabase 自定义域名](https://supabase.com/docs/guides/platform/custom-domains)

---

## 💰 费用

### Cloudflare（免费计划）

- ✅ 无限带宽
- ✅ 免费 SSL 证书
- ✅ 基础 DDoS 防护
- ✅ CDN 加速
- ✅ Tunnel 功能

### 域名

- 约 ¥50-100/年（根据后缀不同）
- Cloudflare Registrar：成本价

---

**现在开始配置吧！** 🚀

推荐使用 **Cloudflare Tunnel**，因为：
- 不需要公网 IP
- 配置简单
- 完全免费
- 最安全
