# 🚀 部署到新电脑迁移指南

## 前提条件

新电脑需要：
- ✅ Windows 10/11
- ✅ Docker Desktop
- ✅ 至少 8GB 内存
- ✅ 至少 50GB 可用磁盘空间

---

## 📝 配置文件修改清单

假设：
- **当前电脑 IP**: 192.168.0.100
- **新电脑 IP**: 192.168.0.200

### 1. `.env.local` (开发环境)

```bash
# 🏠 局域网访问使用内网 IP（修改为新电脑 IP）
NEXT_PUBLIC_SUPABASE_URL_LAN=http://192.168.0.200:54321

# 其他配置保持不变
NEXT_PUBLIC_SUPABASE_URL=https://db.alustarscrm.site
NEXT_PUBLIC_SUPABASE_URL_LOCALHOST=http://localhost:54321
```

### 2. `.env.production` (生产环境)

```bash
# API 外部访问地址（修改为新电脑 IP）
API_EXTERNAL_URL=http://192.168.0.200:54321

# 网站地址（修改为新电脑 IP）
SITE_URL=http://192.168.0.200:3000

# 其他配置保持不变
NEXT_PUBLIC_SUPABASE_URL=https://db.alustarscrm.site
JWT_SECRET=...
POSTGRES_PASSWORD=...
```

### 3. `supabase/config.toml`

```toml
[studio]
enabled = true
port = 54323
# 修改为新电脑 IP
api_url = "http://192.168.0.200:54321"

[auth]
enabled = true
site_url = "http://localhost:3000"
# 修改为新电脑 IP
additional_redirect_urls = [
  "http://localhost:3000", 
  "http://127.0.0.1:3000", 
  "http://192.168.0.200:3000"
]
```

### 4. `cloudflared/config.yml` (如果使用)

```yaml
# 保持不变，使用 localhost
ingress:
  - hostname: alustarscrm.site
    service: http://localhost:3000
  
  - hostname: db.alustarscrm.site
    service: http://localhost:54321
```

**注意**：cloudflared 配置使用 localhost，不需要修改！

### 5. `lib/supabase/config.ts`

自动检测逻辑，无需修改！代码会自动识别访问方式。

---

## 🚀 部署步骤

### 方法 1：Docker 部署（推荐）⭐

#### 1. 安装 Docker Desktop

在新电脑上安装 Docker Desktop：
```
https://www.docker.com/products/docker-desktop/
```

#### 2. 复制项目到新电脑

```powershell
# 选项 A：Git 克隆
git clone <你的仓库> D:\AlustarsCRM

# 选项 B：直接复制文件夹
# 将整个 AlustarsCRM 文件夹复制到 D:\AlustarsCRM
```

#### 3. 修改配置文件

```powershell
cd D:\AlustarsCRM

# 编辑配置文件（参考上面的清单）
notepad .env.production
notepad supabase\config.toml
```

**快速替换脚本**：

创建 `scripts/update-ip.ps1`：

```powershell
# IP 地址更新脚本
param(
    [string]$OldIP = "192.168.0.100",
    [string]$NewIP = "192.168.0.200"
)

Write-Host "🔄 更新 IP 地址: $OldIP → $NewIP" -ForegroundColor Cyan

# 更新 .env.local
(Get-Content .env.local) -replace $OldIP, $NewIP | Set-Content .env.local
Write-Host "✅ 已更新 .env.local" -ForegroundColor Green

# 更新 .env.production
(Get-Content .env.production) -replace $OldIP, $NewIP | Set-Content .env.production
Write-Host "✅ 已更新 .env.production" -ForegroundColor Green

# 更新 config.toml
(Get-Content supabase\config.toml) -replace $OldIP, $NewIP | Set-Content supabase\config.toml
Write-Host "✅ 已更新 supabase\config.toml" -ForegroundColor Green

Write-Host "`n✅ IP 地址更新完成！" -ForegroundColor Green
```

使用方法：
```powershell
# 新电脑 IP 是 192.168.0.200
.\scripts\update-ip.ps1 -OldIP "192.168.0.100" -NewIP "192.168.0.200"
```

#### 4. 启动服务

```powershell
# 构建并启动（首次）
.\start.ps1 -Build -WithTunnel

# 或手动启动
docker-compose -f docker-compose.prod.yml --profile with-tunnel --env-file .env.production up -d --build
```

#### 5. 配置防火墙

```powershell
# 以管理员身份运行
.\scripts\update-firewall.ps1
```

#### 6. 设置开机自启（可选）

```powershell
# 使用 NSSM
nssm install AlustarsCRM "D:\AlustarsCRM\scripts\start-service-with-tunnel.bat"
nssm set AlustarsCRM Start SERVICE_AUTO_START
nssm start AlustarsCRM
```

---

### 方法 2：传统部署（不使用 Docker）

#### 1. 安装依赖

```powershell
# 安装 Node.js 20+
# https://nodejs.org/

# 安装 Supabase CLI
npm install -g supabase
```

#### 2. 复制项目

```powershell
# 复制项目文件夹到新电脑
# D:\AlustarsCRM
```

#### 3. 修改配置

```powershell
# 使用 IP 更新脚本
.\scripts\update-ip.ps1 -NewIP "192.168.0.200"
```

#### 4. 安装 npm 依赖

```powershell
cd D:\AlustarsCRM
npm install
# 或
yarn install
```

#### 5. 启动 Supabase

```powershell
supabase start
```

#### 6. 启动 Next.js

```powershell
# 开发模式
npm run dev

# 生产模式
npm run build
npm start
```

#### 7. 启动 cloudflared（可选）

```powershell
cloudflared tunnel run alustars-crm-tunnel
```

---

## 🔍 验证部署

### 1. 检查服务状态

```powershell
# Docker 方式
docker-compose -f docker-compose.prod.yml ps

# 传统方式
# 检查浏览器能否访问
```

### 2. 访问测试

在新电脑上测试：

| 服务 | URL | 预期结果 |
|------|-----|----------|
| **Next.js** | http://localhost:3000 | ✅ 正常显示 |
| **Next.js (局域网)** | http://192.168.0.200:3000 | ✅ 正常显示 |
| **Supabase API** | http://localhost:54321 | ✅ API 响应 |
| **Supabase Studio** | http://localhost:54323 | ✅ 管理界面 |
| **外网访问** | https://alustarscrm.site | ✅ 正常显示 |

在其他局域网设备上测试：

| 服务 | URL | 预期结果 |
|------|-----|----------|
| **Next.js** | http://192.168.0.200:3000 | ✅ 正常显示 |
| **Supabase Studio** | http://192.168.0.200:54323 | ✅ 管理界面 |

### 3. 检查自动 IP 切换

打开浏览器控制台（F12），查看日志：

```javascript
// 本机访问 localhost:3000
💻 检测到本机访问，使用 localhost Supabase: http://localhost:54321

// 局域网访问 192.168.0.200:3000
🏠 检测到局域网访问，使用内网 Supabase: http://192.168.0.200:54321

// 外网访问 alustarscrm.site
🌐 使用公网 Supabase: https://db.alustarscrm.site
```

---

## 📊 数据迁移（可选）

如果需要迁移现有数据：

### 1. 导出数据（旧电脑）

```powershell
# 导出数据库
docker exec alustarscrm-supabase-db pg_dump -U postgres postgres > backup.sql

# 或 Supabase CLI
supabase db dump -f backup.sql

# 备份上传文件
Copy-Item -Recurse .\supabase\.volumes\storage\ .\backup\storage\
```

### 2. 导入数据（新电脑）

```powershell
# 导入数据库
docker exec -i alustarscrm-supabase-db psql -U postgres postgres < backup.sql

# 或 Supabase CLI
supabase db push

# 恢复上传文件
Copy-Item -Recurse .\backup\storage\ .\supabase\.volumes\storage\
```

---

## ⚠️ 常见问题

### 1. 防火墙阻止访问

```powershell
# 允许端口
.\scripts\update-firewall.ps1
```

### 2. IP 地址配置错误

```powershell
# 重新运行 IP 更新脚本
.\scripts\update-ip.ps1 -NewIP "正确的IP"

# 重启服务
docker-compose -f docker-compose.prod.yml restart
```

### 3. Docker 容器无法启动

```powershell
# 查看日志
docker-compose -f docker-compose.prod.yml logs

# 重新构建
docker-compose -f docker-compose.prod.yml up -d --build --force-recreate
```

### 4. 外网域名无法访问

检查 cloudflared 是否运行：
```powershell
docker ps | findstr cloudflared

# 如果没有运行，启动它
docker-compose -f docker-compose.prod.yml --profile with-tunnel up -d
```

---

## 🎯 快速检查清单

部署完成后检查：

- [ ] Docker Desktop 已安装并运行
- [ ] 项目代码已复制到新电脑
- [ ] IP 地址已更新（3 个配置文件）
- [ ] 防火墙规则已添加
- [ ] Docker 容器已启动
- [ ] 本机访问 localhost:3000 正常
- [ ] 局域网访问 192.168.0.200:3000 正常
- [ ] 外网访问 alustarscrm.site 正常（如果启用）
- [ ] 自动 IP 切换工作正常
- [ ] 开机自启已配置（如需要）

---

## 📞 支持

遇到问题？
1. 查看日志：`docker-compose -f docker-compose.prod.yml logs`
2. 检查配置：`.\scripts\update-ip.ps1 -NewIP "你的IP"`
3. 重启服务：`docker-compose -f docker-compose.prod.yml restart`
