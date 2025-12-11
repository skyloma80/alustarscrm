# Cloudflare Tunnel (cloudflared) 部署文档

## 📋 目录
- [简介](#简介)
- [准备工作](#准备工作)
- [安装 cloudflared](#安装-cloudflared)
- [配置 Cloudflare Tunnel](#配置-cloudflare-tunnel)
- [配置域名解析](#配置域名解析)
- [配置本地服务](#配置本地服务)
- [启动和测试](#启动和测试)
- [设置开机自启](#设置开机自启)
- [故障排查](#故障排查)

---

## 🎯 简介

### 什么是 Cloudflare Tunnel？
Cloudflare Tunnel 是一个安全的隧道服务，可以将本地应用暴露到互联网，无需公网 IP 或开放防火墙端口。

### 我们的部署架构
```
Internet (用户访问)
    ↓
Cloudflare CDN (全球节点)
    ↓
Cloudflare Tunnel (加密隧道)
    ↓
本地服务器 (运行在 localhost)
    ├─ alustarscrm.site → http://localhost:3000 (Next.js CRM 应用)
    └─ db.alustarscrm.site → http://localhost:54321 (Supabase Studio)
```

---

## 🛠️ 准备工作

### 1. 注册 Cloudflare 账号
- **网站**: https://dash.cloudflare.com/sign-up
- 使用邮箱注册账号
- 验证邮箱

### 2. 添加域名到 Cloudflare
- **网站**: https://dash.cloudflare.com/
- 点击 "Add a Site"
- 输入你的域名（例如：`alustarscrm.site`）
- 选择免费计划 (Free Plan)
- Cloudflare 会显示 2 个 Nameserver 地址（记下来）

### 3. 修改域名的 Nameserver
- 去你的域名注册商（如 GoDady, Namecheap, 阿里云等）
- 找到域名管理 → DNS 设置
- 将 Nameserver 修改为 Cloudflare 提供的地址

**⚠️ 重要提示**：
- 每个域名的 Nameserver 地址**都不相同**
- 必须使用 Cloudflare 实际显示给你的地址
- **不要使用下面的示例地址**，这只是格式参考

**Nameserver 地址格式示例**：
  ```
  xxx.ns.cloudflare.com
  yyy.ns.cloudflare.com
  ```

- 等待 DNS 生效（通常 5-30 分钟）

---

## 📥 安装 cloudflared

### Windows 系统

1. **下载 cloudflared**
   - **官方下载页**: https://github.com/cloudflare/cloudflared/releases
   - 下载 `cloudflared-windows-amd64.exe`
   - 或使用直接链接: https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe

2. **安装**
   ```powershell
   # 方法1: 重命名并移动到系统目录
   # 将下载的文件重命名为 cloudflared.exe
   # 移动到 C:\Windows\System32\ 目录

   # 方法2: 使用命令行安装（推荐）
   # 以管理员身份运行 PowerShell
   cd Downloads
   .\cloudflared-windows-amd64.exe --version
   # 确认可以运行后，将其添加到 PATH 环境变量
   ```

3. **验证安装**
   ```powershell
   cloudflared --version
   # 应该显示版本号，例如: cloudflared version 2024.x.x
   ```

### macOS 系统

```bash
# 使用 Homebrew 安装
brew install cloudflare/cloudflare/cloudflared

# 验证安装
cloudflared --version
```

### Linux 系统

```bash
# Debian/Ubuntu
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared-linux-amd64.deb

# 验证安装
cloudflared --version
```

---

## 🔧 配置 Cloudflare Tunnel

### 1. 登录 Cloudflare
```powershell
cloudflared tunnel login
```
- 会自动打开浏览器
- 选择你的域名（例如：`alustarscrm.site`）
- 点击 "Authorize"
- 完成后，凭证文件会保存在 `C:\Users\{你的用户名}\.cloudflared\` 目录

### 2. 创建 Tunnel
```powershell
cloudflared tunnel create alustars-crm-tunnel
```

**输出示例**：
```
Created tunnel alustars-crm-tunnel with id e4f0f922-3a3e-4a44-9d82-08899dbca56f
```

**记下这个 Tunnel ID**！你会需要它。

生成的文件：
- `C:\Users\hw\.cloudflared\e4f0f922-3a3e-4a44-9d82-08899dbca56f.json` (凭证文件)

### 3. 创建配置文件

在 `C:\Users\{你的用户名}\.cloudflared\` 目录创建 `config.yml` 文件：

```yaml
tunnel: e4f0f922-3a3e-4a44-9d82-08899dbca56f
credentials-file: C:\Users\hw\.cloudflared\e4f0f922-3a3e-4a44-9d82-08899dbca56f.json

ingress:
  # CRM 系统（主应用）
  - hostname: alustarscrm.site
    service: http://localhost:3000
  
  # Supabase 数据库管理界面
  - hostname: db.alustarscrm.site
    service: http://localhost:54321
  
  # 默认规则（必须有，捕获所有其他请求）
  - service: http_status:404
```

**配置说明**：
- `tunnel`: 你的 Tunnel ID
- `credentials-file`: 凭证文件的完整路径（使用你自己的用户名）
- `ingress`: 路由规则
  - `hostname`: 外部访问的域名
  - `service`: 本地服务地址
  - 最后一条规则必须是默认规则（没有 hostname）

---

## 🌐 配置域名解析

### 方法1: 使用命令行（推荐）

```powershell
# 为主域名创建 DNS 记录
cloudflared tunnel route dns alustars-crm-tunnel alustarscrm.site

# 为子域名创建 DNS 记录
cloudflared tunnel route dns alustars-crm-tunnel db.alustarscrm.site
```

### 方法2: 在 Cloudflare Dashboard 手动配置

1. 登录 Cloudflare Dashboard: https://dash.cloudflare.com/
2. 选择你的域名
3. 点击 "DNS" 菜单
4. 点击 "Add record"

**添加以下记录**：

| Type | Name | Content | Proxy status |
|------|------|---------|--------------|
| CNAME | @ | e4f0f922-3a3e-4a44-9d82-08899dbca56f.cfargotunnel.com | Proxied (橙色云) |
| CNAME | db | e4f0f922-3a3e-4a44-9d82-08899dbca56f.cfargotunnel.com | Proxied (橙色云) |

**格式说明**：
- `Content` 格式: `{your-tunnel-id}.cfargotunnel.com`
- `@` 表示根域名 (alustarscrm.site)
- `db` 表示子域名 (db.alustarscrm.site)
- Proxy status 必须是 "Proxied"（橙色云图标）

---

## 🚀 配置本地服务

### 1. 确保本地服务正在运行

**启动 Next.js CRM 应用**：
```powershell
cd D:\AlustarsCRM
yarn dev
# 或
npm run dev

# 确认运行在 http://localhost:3000
```

**启动 Supabase (如果需要)**：
```powershell
supabase start
# Supabase Studio 会运行在 http://localhost:54321
```

### 2. 测试本地访问
- 浏览器访问 `http://localhost:3000` 确认 CRM 正常
- 浏览器访问 `http://localhost:54321` 确认 Supabase Studio 正常

---

## ✅ 启动和测试

### 1. 启动 Tunnel

```powershell
cloudflared tunnel run alustars-crm-tunnel
```

**成功输出示例**：
```
INF Starting tunnel tunnelID=e4f0f922-3a3e-4a44-9d82-08899dbca56f
INF Connection registered connIndex=0 location=HKG
INF Connection registered connIndex=1 location=HKG
INF Connection registered connIndex=2 location=LAX
INF Connection registered connIndex=3 location=LAX
```

### 2. 测试外部访问

在浏览器中访问：
- ✅ `https://alustarscrm.site` → 应该看到你的 CRM 系统
- ✅ `https://db.alustarscrm.site` → 应该看到 Supabase Studio

**注意**：
- Cloudflare 自动提供 HTTPS (SSL/TLS)
- 不需要配置证书
- 自动全球 CDN 加速

---

## 🔄 设置开机自启

### Windows 系统

1. **安装为 Windows 服务**
   ```powershell
   # 以管理员身份运行 PowerShell
   cloudflared service install
   ```

2. **启动服务**
   ```powershell
   # 方法1: 使用命令行
   net start cloudflared

   # 方法2: 使用服务管理器
   # Win + R → services.msc
   # 找到 "Cloudflare Tunnel" 服务
   # 右键 → 启动
   ```

3. **设置自动启动**
   ```powershell
   # 使用命令行
   sc config cloudflared start= auto

   # 或在服务管理器中
   # 右键服务 → 属性 → 启动类型 → 自动
   ```

### macOS/Linux 系统

```bash
# 安装为系统服务
sudo cloudflared service install

# 启动服务
sudo systemctl start cloudflared

# 设置开机自启
sudo systemctl enable cloudflared
```

---

## 🐛 故障排查

### 问题1: "tunnel not found" 错误

**原因**: Tunnel 未正确创建或配置文件中的 ID 不正确

**解决**:
```powershell
# 列出所有 tunnel
cloudflared tunnel list

# 确认你的 tunnel 存在
# 检查 config.yml 中的 tunnel ID 是否匹配
```

### 问题2: 无法访问网站（502 Bad Gateway）

**原因**: 本地服务未运行或端口不正确

**解决**:
1. 确认本地服务正在运行
   ```powershell
   # 检查端口占用
   netstat -ano | findstr :3000
   netstat -ano | findstr :54321
   ```

2. 在浏览器测试本地访问
   - `http://localhost:3000`
   - `http://localhost:54321`

3. 检查 config.yml 中的端口号是否正确

### 问题2.5: "Unauthorized" 或认证错误

**原因**: Next.js 中间件的认证检查阻止了请求

**现象**:
```
malformed HTTP response "Unauthorized"
```

**解决**:
1. 临时禁用认证检查（仅开发环境）
   - 编辑 `lib/supabase/middleware.ts`
   - 注释掉认证重定向逻辑

2. 确保通过外部访问时已登录
   - 先访问 `https://alustarscrm.site/login`
   - 登录后再访问其他页面

3. 检查 Cookie 设置
   - 确保 Cookie 的 `SameSite` 和 `Secure` 属性正确
   - 生产环境需要配置 `SESSION_COOKIE_DOMAIN`

**注意**: 生产环境必须保留认证检查！

### 问题3: DNS 解析失败

**原因**: DNS 记录未正确配置或未生效

**解决**:
1. 检查 DNS 记录
   ```powershell
   nslookup alustarscrm.site
   nslookup db.alustarscrm.site
   ```

2. 在 Cloudflare Dashboard 检查 DNS 记录
   - 确认 CNAME 记录存在
   - 确认 Proxy status 是 "Proxied"

3. 清除 DNS 缓存
   ```powershell
   ipconfig /flushdns
   ```

### 问题4: Tunnel 无法启动

**原因**: 配置文件格式错误或凭证文件丢失

**解决**:
1. 验证配置文件
   ```powershell
   cloudflared tunnel ingress validate
   ```

2. 检查凭证文件是否存在
   ```powershell
   dir C:\Users\hw\.cloudflared\*.json
   ```

3. 重新登录
   ```powershell
   cloudflared tunnel login
   ```

### 问题5: 服务无法自启

**原因**: Windows 服务配置问题

**解决**:
```powershell
# 卸载服务
cloudflared service uninstall

# 重新安装
cloudflared service install

# 手动启动测试
cloudflared tunnel run alustars-crm-tunnel
```

---

## 📝 在新电脑上部署清单

### 步骤1: 安装 cloudflared
- [ ] 下载并安装 cloudflared
- [ ] 验证安装 `cloudflared --version`

### 步骤2: 复制配置文件
从旧电脑复制以下文件到新电脑相同位置：
- [ ] `C:\Users\{用户名}\.cloudflared\config.yml`
- [ ] `C:\Users\{用户名}\.cloudflared\{tunnel-id}.json`

**重要**: 需要修改 `config.yml` 中的 `credentials-file` 路径为新电脑的用户名！

### 步骤3: 启动本地服务
- [ ] 启动 Next.js: `cd D:\AlustarsCRM && yarn dev`
- [ ] 启动 Supabase: `supabase start`
- [ ] 测试 `http://localhost:3000`
- [ ] 测试 `http://localhost:54321`

### 步骤4: 启动 Tunnel
- [ ] 手动启动测试: `cloudflared tunnel run alustars-crm-tunnel`
- [ ] 测试外部访问: `https://alustarscrm.site`
- [ ] 安装为服务: `cloudflared service install`
- [ ] 启动服务: `net start cloudflared`

---

## 🔐 安全注意事项

1. **保护凭证文件**
   - `{tunnel-id}.json` 包含敏感信息
   - 不要上传到 Git 或公开分享
   - 备份时加密存储

2. **限制访问**
   - 考虑在 Cloudflare 添加访问策略（Access Rules）
   - 为管理界面 (db.alustarscrm.site) 添加密码保护

3. **定期更新**
   ```powershell
   # 检查更新
   cloudflared update
   
   # 或下载最新版本
   # https://github.com/cloudflare/cloudflared/releases
   ```

---

## 📚 参考资源

- **Cloudflare Tunnel 官方文档**: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/
- **cloudflared GitHub**: https://github.com/cloudflare/cloudflared
- **Cloudflare Dashboard**: https://dash.cloudflare.com/
- **Cloudflare 状态页**: https://www.cloudflarestatus.com/

---

## 💡 高级配置

### 配置多个服务

```yaml
tunnel: your-tunnel-id
credentials-file: /path/to/credentials.json

ingress:
  # 主应用
  - hostname: app.example.com
    service: http://localhost:3000
  
  # API 服务
  - hostname: api.example.com
    service: http://localhost:8080
  
  # WebSocket 服务
  - hostname: ws.example.com
    service: ws://localhost:9000
  
  # SSH 访问
  - hostname: ssh.example.com
    service: ssh://localhost:22
  
  # 默认规则
  - service: http_status:404
```

### 配置访问策略

在 Cloudflare Dashboard:
1. Zero Trust → Access → Applications
2. 创建新应用
3. 添加访问规则（如：特定邮箱、IP 地址等）

---

## 📞 联系支持

如遇到问题：
1. 查看 Cloudflare 日志: `cloudflared tunnel info alustars-crm-tunnel`
2. 查看运行日志: `cloudflared tunnel run alustars-crm-tunnel --loglevel debug`
3. Cloudflare 社区: https://community.cloudflare.com/

---

**文档版本**: 1.0  
**最后更新**: 2024-12-08  
**适用系统**: Windows 10/11, macOS, Linux
