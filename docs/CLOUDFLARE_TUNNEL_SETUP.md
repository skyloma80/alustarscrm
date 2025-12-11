# Cloudflare Tunnel 配置指南

## 📖 目录

- [概述](#概述)
- [为什么选择 Cloudflare Tunnel](#为什么选择-cloudflare-tunnel)
- [前置要求](#前置要求)
- [方案对比](#方案对比)
- [快速开始：Quick Tunnel（临时域名）](#快速开始quick-tunnel临时域名)
- [进阶配置：Named Tunnel（持久化域名）](#进阶配置named-tunnel持久化域名)
- [与项目集成](#与项目集成)
- [故障排查](#故障排查)
- [最佳实践](#最佳实践)
- [常见问题](#常见问题)

---

## 概述

Cloudflare Tunnel 允许你安全地将内网服务（如 Supabase）暴露到公网，无需公网 IP、端口转发或 VPN。

### 工作原理

```
开发机（任何地方）
  ↓ HTTPS
Cloudflare 全球 CDN
  ↓ 加密隧道
Cloudflared（服务器）
  ↓ 本地连接
Supabase (localhost:54321)
```

### 核心优势

- ✅ **无需公网 IP**：直接通过 Cloudflare 的边缘网络访问
- ✅ **自动 HTTPS**：免费 SSL 证书，自动续期
- ✅ **全球 CDN**：通过 Cloudflare 全球网络加速
- ✅ **高安全性**：不暴露服务器真实 IP
- ✅ **简单配置**：比 VPN 配置简单得多
- ✅ **免费使用**：基础功能完全免费

---

## 为什么选择 Cloudflare Tunnel

### 场景对比

| 场景 | 传统方案 | Cloudflare Tunnel |
|------|---------|-------------------|
| 远程访问内网服务 | VPN（复杂配置） | ✅ 简单配置 |
| HTTPS 证书 | 手动申请续期 | ✅ 自动管理 |
| 需要公网 IP | ✅ 必需 | ❌ 不需要 |
| 端口转发 | ✅ 需要配置路由器 | ❌ 不需要 |
| CDN 加速 | ❌ 无 | ✅ 全球加速 |
| DDoS 防护 | ❌ 需额外配置 | ✅ Cloudflare 保护 |

### 与 VPN 对比

| 特性 | WireGuard VPN | Cloudflare Tunnel |
|------|---------------|-------------------|
| 配置难度 | ⭐⭐⭐ 复杂 | ⭐ 简单 |
| 需要公网 IP | ✅ 需要 | ❌ 不需要 |
| HTTPS | ❌ 需手动配置 | ✅ 自动 |
| 客户端 | 需安装 VPN 客户端 | ❌ 浏览器直接访问 |
| 全平台支持 | 需各平台客户端 | ✅ Web 原生支持 |
| 速度 | 直连（快） | CDN（可能更快） |
| 费用 | 免费 | 免费（基础） |

---

## 前置要求

### 服务器端（Windows 11）

- ✅ Windows 10/11 或 Windows Server
- ✅ Supabase 正在运行（端口 54321）
- ✅ 管理员权限（安装服务时需要）
- ✅ 稳定的网络连接

### 客户端（开发机）

- ✅ 现代浏览器（Chrome/Edge/Firefox/Safari）
- ✅ Node.js 和 npm/yarn（运行开发服务器）

### 可选

- Cloudflare 账号（Named Tunnel 需要，免费注册）
- 域名（可选，可使用 Cloudflare 提供的免费域名）

---

## 方案对比

Cloudflare Tunnel 提供两种模式：

### 1. Quick Tunnel（临时域名）

**特点**：
- ⚡ 最快开始，无需注册
- 🎲 每次重启域名会变化
- ⏱️ 适合临时测试和演示
- 🆓 完全免费

**适用场景**：
- 快速测试功能
- 临时演示给客户
- 开发阶段验证

### 2. Named Tunnel（持久化域名）

**特点**：
- 🔒 域名固定不变
- 🚀 可配置为系统服务（开机自启）
- 🌐 可绑定自定义域名
- 📊 支持访问日志和监控

**适用场景**：
- 长期开发使用
- 团队协作
- 生产环境（需自定义域名）

---

## 快速开始：Quick Tunnel（临时域名）

### 第1步：下载 Cloudflared

在**服务器**（Windows 11 - 192.168.0.100）上打开 PowerShell：

#### 方法1：使用浏览器下载（推荐）

1. 访问：https://github.com/cloudflare/cloudflared/releases/latest
2. 下载 `cloudflared-windows-amd64.exe`
3. 重命名为 `cloudflared.exe`
4. 移动到项目目录（例如：`D:\AlustarsCRM`）

#### 方法2：使用 PowerShell 下载

```powershell
# 进入项目目录
cd D:\AlustarsCRM

# 使用 WebClient 下载
$client = New-Object System.Net.WebClient
$client.DownloadFile("https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe", "cloudflared.exe")

# 验证下载
Test-Path .\cloudflared.exe
# 应该返回 True
```

### 第2步：测试运行

```powershell
# 查看版本（验证安装）
.\cloudflared.exe --version

# 应该输出类似：
# cloudflared version 2024.x.x
```

### 第3步：启动 Quick Tunnel

```powershell
# 启动临时隧道，指向 Supabase API
.\cloudflared.exe tunnel --url http://localhost:54321
```

**输出示例**：
```
+--------------------------------------------------------------------------------------------+
|  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable): |
|  https://brave-lion-9876.trycloudflare.com                                                 |
+--------------------------------------------------------------------------------------------+
```

**🎉 恭喜！你的临时域名已创建！**

记下这个域名，例如：`https://brave-lion-9876.trycloudflare.com`

### 第4步：测试访问

在浏览器打开临时域名：
```
https://brave-lion-9876.trycloudflare.com
```

应该看到 Supabase API 的响应（可能是 JSON 或错误页面，说明连接成功）。

### 第5步：更新项目配置

在**开发机**（你的电脑）修改 `.env.local`：

```env
# 使用 Cloudflare 临时域名
NEXT_PUBLIC_SUPABASE_URL=https://brave-lion-9876.trycloudflare.com
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的anon_key
```

**⚠️ 注意**：将 `brave-lion-9876` 替换为你实际得到的域名！

### 第6步：重启开发服务器

```powershell
# 停止当前服务器（Ctrl+C）
# 重新启动
npm run dev
# 或
yarn dev
```

### 第7步：验证功能

在应用中测试文件下载等功能：

1. 打开浏览器开发者工具（F12）
2. 切换到 Network 选项卡
3. 尝试下载文件
4. 检查请求 URL：

**期望看到**：
```
URL: https://brave-lion-9876.trycloudflare.com/storage/v1/object/...
Status: 200 OK ✅
```

### Quick Tunnel 使用提示

✅ **优点**：
- 无需注册，即开即用
- 配置超简单

❌ **限制**：
- 每次重启域名会变
- 需要手动启动
- 不支持开机自启
- 可能有流量限制

💡 **最佳实践**：
- 用于快速测试和验证
- 记录每次的临时域名
- 准备好随时更新 `.env.local`

---

## 进阶配置：Named Tunnel（持久化域名）

适合长期使用，域名固定不变，可配置为系统服务。

### 第1步：注册 Cloudflare 账号

1. 访问：https://dash.cloudflare.com/sign-up
2. 注册免费账号（需要邮箱验证）
3. 登录到 Dashboard

### 第2步：登录 Cloudflare

在服务器运行：

```powershell
.\cloudflared.exe tunnel login
```

**会发生什么**：
1. 自动打开浏览器
2. 显示授权页面
3. 选择要使用的域名（如果有）
4. 点击 "Authorize"

**成功后**：
```
You have successfully logged in.
If you wish to copy your credentials to a server, they have been saved to:
C:\Users\你的用户名\.cloudflared\cert.pem
```

### 第3步：创建 Tunnel

```powershell
# 创建一个名为 "supabase-tunnel" 的隧道
.\cloudflared.exe tunnel create supabase-tunnel
```

**输出示例**：
```
Tunnel credentials written to C:\Users\Administrator\.cloudflared\abc123-def456-ghi789.json
Created tunnel supabase-tunnel with id abc123-def456-ghi789
```

**重要**：
- 记下 **Tunnel ID**（例如：`abc123-def456-ghi789`）
- JSON 文件包含凭证，不要删除或分享

### 第4步：创建配置文件

```powershell
# 获取配置文件路径
$configDir = "$env:USERPROFILE\.cloudflared"
New-Item -ItemType Directory -Path $configDir -Force

# 创建配置文件
notepad "$configDir\config.yml"
```

**配置文件内容**（将 `<tunnel-id>` 替换为你的实际 Tunnel ID）：

```yaml
# Tunnel ID
tunnel: abc123-def456-ghi789

# 凭证文件路径
credentials-file: C:\Users\Administrator\.cloudflared\abc123-def456-ghi789.json

# 入口规则
ingress:
  # Supabase API - 所有请求都转发到本地 Supabase
  - service: http://localhost:54321
```

**⚠️ 注意**：
- 将 `tunnel:` 后面的 ID 替换为你的 Tunnel ID
- 将 `credentials-file:` 路径中的 JSON 文件名替换为实际文件名
- 路径使用**正斜杠** `/` 或**双反斜杠** `\\`

### 第5步：获取 Tunnel 域名

```powershell
# 查看 Tunnel 信息
.\cloudflared.exe tunnel info supabase-tunnel
```

**输出示例**：
```
ID: abc123-def456-ghi789
NAME: supabase-tunnel
CREATED: 2024-xx-xx
CONNECTIONS: 0
```

**你的 Tunnel 域名**：
```
https://<tunnel-id>.cfargotunnel.com
```

例如：`https://abc123-def456-ghi789.cfargotunnel.com`

### 第6步：测试运行 Tunnel

```powershell
# 启动 Tunnel
.\cloudflared.exe tunnel run supabase-tunnel
```

**成功输出**：
```
Connection registered
connIndex=0 ip=xxx.xxx.xxx.xxx location=XXX
```

**测试访问**：

在浏览器打开：
```
https://abc123-def456-ghi789.cfargotunnel.com
```

应该能访问 Supabase API。

### 第7步：安装为 Windows 服务（开机自启）

停止当前运行的 Tunnel（Ctrl+C），然后：

```powershell
# 以管理员身份运行 PowerShell

# 安装服务
.\cloudflared.exe service install

# 启动服务
net start cloudflared

# 设置为自动启动
sc config cloudflared start= auto

# 验证服务状态
Get-Service cloudflared
```

**应该看到**：
```
Status   Name               DisplayName
------   ----               -----------
Running  cloudflared        Cloudflare Tunnel
```

### 第8步：更新项目配置

在**开发机**修改 `.env.local`：

```env
# 使用 Cloudflare Named Tunnel 域名（固定不变）
NEXT_PUBLIC_SUPABASE_URL=https://abc123-def456-ghi789.cfargotunnel.com
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的anon_key
```

### 第9步：配置自定义域名（可选）

如果你有自己的域名（例如：`yourdomain.com`）：

#### 在 Cloudflare Dashboard：

1. **添加域名到 Cloudflare**
   - 访问：https://dash.cloudflare.com
   - 点击 "Add a Site"
   - 输入你的域名，选择免费计划
   - 修改域名 NS 服务器为 Cloudflare 提供的 NS
   - 等待生效（几分钟到24小时）

2. **配置 DNS 记录**
   - 进入你的域名管理
   - DNS → Records → Add record
   
   | Type  | Name      | Target                              | Proxy |
   |-------|-----------|-------------------------------------|-------|
   | CNAME | supabase  | abc123-def456-ghi789.cfargotunnel.com | ✅ Proxied |

3. **更新配置文件**

修改 `config.yml`：

```yaml
tunnel: abc123-def456-ghi789
credentials-file: C:\Users\Administrator\.cloudflared\abc123-def456-ghi789.json

ingress:
  # 自定义域名
  - hostname: supabase.yourdomain.com
    service: http://localhost:54321
  
  # 默认规则（必须保留）
  - service: http_status:404
```

4. **重启服务**

```powershell
# 重启 Cloudflared 服务
Restart-Service cloudflared
```

5. **更新项目配置**

```env
NEXT_PUBLIC_SUPABASE_URL=https://supabase.yourdomain.com
```

---

## 与项目集成

### 更新环境变量

在开发机的 `.env.local`：

```env
# Supabase 配置（Cloudflare Tunnel）
NEXT_PUBLIC_SUPABASE_URL=https://your-tunnel-domain.cfargotunnel.com
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Supabase Service Role Key（服务端操作）
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Supabase CORS 配置

如果遇到 CORS 错误，需要在服务器的 `supabase/config.toml` 配置：

```toml
[api]
# 允许的来源（添加你的 Tunnel 域名）
additional_allowed_origins = [
  "https://your-tunnel-domain.cfargotunnel.com",
  "https://supabase.yourdomain.com"  # 如果使用自定义域名
]
```

然后重启 Supabase：

```powershell
supabase stop
supabase start
```

### 验证集成

1. **启动开发服务器**

```powershell
npm run dev
```

2. **测试功能**
   - 登录/注册
   - 数据查询
   - 文件上传/下载
   - Realtime 功能

3. **检查网络请求**（F12 → Network）
   - URL 应该指向 Tunnel 域名
   - 状态码应该是 200 OK
   - 响应内容正确

---

## 故障排查

### 问题1：无法启动 Tunnel

**症状**：
```
Error: failed to connect to the edge
```

**解决方案**：
1. 检查网络连接
2. 确认 Supabase 正在运行
3. 检查防火墙是否阻止 cloudflared
4. 尝试重新登录：`.\cloudflared.exe tunnel login`

### 问题2：404 Not Found

**症状**：访问 Tunnel 域名返回 404

**解决方案**：
1. 确认 Supabase 正在运行：
   ```powershell
   supabase status
   netstat -an | findstr "54321"
   ```

2. 检查 `config.yml` 配置是否正确
3. 检查 service 地址：`http://localhost:54321`（不是 `127.0.0.1`）

### 问题3：CORS 错误

**症状**：
```
Access to fetch at '...' has been blocked by CORS policy
```

**解决方案**：

在服务器的 `supabase/config.toml` 添加：

```toml
[api]
additional_allowed_origins = ["https://your-tunnel-domain"]
```

重启 Supabase：
```powershell
supabase stop
supabase start
```

### 问题4：Tunnel 服务无法启动

**症状**：
```
Error 1053: The service did not respond to the start request
```

**解决方案**：

1. 检查配置文件路径：
   ```powershell
   Test-Path "$env:USERPROFILE\.cloudflared\config.yml"
   Test-Path "$env:USERPROFILE\.cloudflared\<tunnel-id>.json"
   ```

2. 验证配置文件语法（YAML 格式敏感）
3. 手动测试：
   ```powershell
   .\cloudflared.exe tunnel run supabase-tunnel
   ```
   
4. 查看错误日志：
   ```powershell
   Get-EventLog -LogName Application -Source cloudflared -Newest 10
   ```

### 问题5：域名变化（Quick Tunnel）

**症状**：每次重启 cloudflared，域名都不一样

**原因**：Quick Tunnel 的临时域名每次都会重新生成

**解决方案**：
- 使用 Named Tunnel 获得固定域名
- 或每次更新 `.env.local` 中的新域名

### 问题6：连接超时

**症状**：
```
Error: dial tcp: lookup localhost: no such host
```

**解决方案**：

修改 `config.yml`，使用 `127.0.0.1` 代替 `localhost`：

```yaml
ingress:
  - service: http://127.0.0.1:54321
```

### 问题7：文件上传/下载失败

**症状**：文件上传或下载返回错误

**原因**：Cloudflare 有文件大小限制（免费版 100MB）

**解决方案**：
1. 检查文件大小
2. 考虑使用直连或其他方案处理大文件
3. 或升级 Cloudflare 计划

---

## 最佳实践

### 1. 安全性

#### 使用强凭证保护
- 凭证文件（`*.json`）权限设置为仅管理员可读
- 不要将凭证提交到版本控制
- 定期更换 Tunnel

#### 配置访问控制
在 Cloudflare Dashboard 可以配置：
- IP 白名单
- 地理位置限制
- 访问策略（Cloudflare Access）

### 2. 性能优化

#### 启用 Cloudflare 缓存
在 Cloudflare Dashboard：
- 设置合适的缓存规则
- 为静态资源启用长期缓存
- 配置页面规则优化性能

#### 压缩优化
Cloudflare 自动提供：
- Brotli 压缩
- HTTP/2
- WebP 图片优化

### 3. 监控和日志

#### 查看 Tunnel 日志
```powershell
# Windows 事件日志
Get-EventLog -LogName Application -Source cloudflared -Newest 50

# 或查看服务日志
Get-Content "C:\Windows\System32\config\systemprofile\.cloudflared\cloudflared.log"
```

#### Cloudflare Analytics
在 Cloudflare Dashboard：
- 查看流量统计
- 监控请求延迟
- 分析错误率

### 4. 备份和恢复

#### 备份重要文件
```powershell
# 备份凭证和配置
$backupDir = "D:\Backups\cloudflared"
New-Item -ItemType Directory -Path $backupDir -Force

Copy-Item "$env:USERPROFILE\.cloudflared\*.json" $backupDir
Copy-Item "$env:USERPROFILE\.cloudflared\config.yml" $backupDir
Copy-Item "$env:USERPROFILE\.cloudflared\cert.pem" $backupDir
```

#### 恢复配置
```powershell
# 恢复备份
Copy-Item "D:\Backups\cloudflared\*" "$env:USERPROFILE\.cloudflared\"
```

### 5. 多环境配置

#### 开发环境
```yaml
# config-dev.yml
tunnel: dev-tunnel-id
credentials-file: dev-credentials.json
ingress:
  - service: http://localhost:54321
```

#### 生产环境
```yaml
# config-prod.yml
tunnel: prod-tunnel-id
credentials-file: prod-credentials.json
ingress:
  - hostname: api.yourdomain.com
    service: http://localhost:54321
  - service: http_status:404
```

使用不同配置启动：
```powershell
# 开发
.\cloudflared.exe tunnel --config config-dev.yml run dev-tunnel

# 生产
.\cloudflared.exe tunnel --config config-prod.yml run prod-tunnel
```

---

## 常见问题

### Q: Quick Tunnel 和 Named Tunnel 可以同时用吗？

A: 可以，但建议选择一种方式。Quick Tunnel 适合临时测试，Named Tunnel 适合长期使用。

### Q: 免费版有什么限制？

A: Cloudflare Tunnel 基础功能完全免费，限制包括：
- 单个文件最大 100MB（上传/下载）
- 每个账号最多 50 个 Tunnels
- 基础 DDoS 防护

付费版提供更大的文件支持、高级安全功能和优先支持。

### Q: 如何删除不用的 Tunnel？

```powershell
# 查看所有 Tunnel
.\cloudflared.exe tunnel list

# 删除指定 Tunnel
.\cloudflared.exe tunnel delete <tunnel-name-or-id>
```

### Q: Tunnel 会影响性能吗？

A: 延迟会略微增加（通常 10-50ms），因为流量经过 Cloudflare 边缘网络。但得益于全球 CDN，可能比直连更快。

### Q: 可以用 Cloudflare Tunnel 暴露数据库吗？

A: 技术上可以，但**强烈不推荐**。数据库应该只允许内网访问，通过 API 层（如 Supabase API）暴露服务更安全。

### Q: 服务器重启后 Tunnel 会自动启动吗？

A: 如果安装为 Windows 服务并设置为自动启动，会自动启动。Quick Tunnel 需要手动启动。

### Q: 如何更新 cloudflared？

```powershell
# 下载新版本
$client = New-Object System.Net.WebClient
$client.DownloadFile("https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe", "cloudflared-new.exe")

# 停止服务
net stop cloudflared

# 替换文件
Move-Item cloudflared-new.exe cloudflared.exe -Force

# 重新安装服务
.\cloudflared.exe service install

# 启动服务
net start cloudflared
```

### Q: 支持 WebSocket 吗？

A: 是的，Cloudflare Tunnel 完全支持 WebSocket，Supabase Realtime 可以正常工作。

### Q: 如何查看当前连接状态？

```powershell
# 查看 Tunnel 状态
.\cloudflared.exe tunnel info <tunnel-name>

# 查看服务状态
Get-Service cloudflared

# 查看连接日志
Get-EventLog -LogName Application -Source cloudflared -Newest 10
```

---

## 总结

### Quick Tunnel（临时域名）- 快速开始

```powershell
# 1. 下载
$client = New-Object System.Net.WebClient
$client.DownloadFile("https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe", "cloudflared.exe")

# 2. 启动
.\cloudflared.exe tunnel --url http://localhost:54321

# 3. 记下临时域名（例如：https://xxx.trycloudflare.com）

# 4. 更新 .env.local
NEXT_PUBLIC_SUPABASE_URL=https://xxx.trycloudflare.com
```

### Named Tunnel（持久化域名）- 推荐长期使用

```powershell
# 1. 登录
.\cloudflared.exe tunnel login

# 2. 创建 Tunnel
.\cloudflared.exe tunnel create supabase-tunnel

# 3. 创建配置文件（见上文）

# 4. 测试运行
.\cloudflared.exe tunnel run supabase-tunnel

# 5. 安装为服务
.\cloudflared.exe service install
net start cloudflared

# 6. 使用固定域名（https://<tunnel-id>.cfargotunnel.com）
```

### 下一步

- ✅ 配置自定义域名（如果有域名）
- ✅ 设置监控和日志
- ✅ 配置 Cloudflare 防火墙规则
- ✅ 启用 Cloudflare Access（更高级的访问控制）

---

## 相关资源

- [Cloudflare Tunnel 官方文档](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)
- [Cloudflared GitHub](https://github.com/cloudflare/cloudflared)
- [Cloudflare Dashboard](https://dash.cloudflare.com)
- [Cloudflare Community](https://community.cloudflare.com/)

---

**文档版本**: v1.0  
**最后更新**: 2024-12-08  
**适用版本**: cloudflared 2024.x+
