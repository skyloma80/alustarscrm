# 生产部署指南（无 Docker）

## 📋 前置要求

- Node.js 18+ 
- Yarn 包管理器
- Windows Server 2016+ 或 Windows 10/11
- Supabase（本地或云端）

## 🚀 部署方式

### 方式 1：使用 PM2（推荐）

PM2 是一个进程管理器，支持自动重启、日志管理、负载均衡等功能。

```powershell
# 1. 运行部署脚本
.\deploy-production.ps1

# 2. 选择选项 1（使用 PM2）
```

**PM2 常用命令：**
```bash
pm2 status              # 查看状态
pm2 logs alustars-crm   # 查看日志
pm2 restart alustars-crm # 重启应用
pm2 stop alustars-crm    # 停止应用
pm2 monit               # 实时监控
```

### 方式 2：直接运行

```powershell
# 1. 构建应用
yarn build

# 2. 启动服务器
yarn start

# 或使用批处理文件
.\start-production.bat
```

### 方式 3：作为 Windows 服务

使用 `node-windows` 或 `nssm` 将应用注册为 Windows 服务。

#### 使用 NSSM（推荐）

1. 下载 NSSM：https://nssm.cc/download

2. 安装服务：
```powershell
# 以管理员身份运行
nssm install AlustarsCRM "C:\Program Files\nodejs\node.exe"
nssm set AlustarsCRM AppDirectory "D:\AlustarsCRM"
nssm set AlustarsCRM AppParameters "node_modules\next\dist\bin\next start"
nssm set AlustarsCRM DisplayName "Alustars CRM"
nssm set AlustarsCRM Description "Alustars CRM Next.js Application"
```

3. 启动服务：
```powershell
nssm start AlustarsCRM
```

## 🔧 环境配置

### 1. 生产环境变量

创建 `.env.production.local` 文件：

```env
# 生产 Supabase 配置
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key

# 应用配置
NODE_ENV=production
PORT=3000
```

### 2. 端口配置

默认端口是 3000，可通过环境变量修改：

```powershell
$env:PORT = 8080
yarn start
```

## 🌐 反向代理配置

### 使用 IIS

1. 安装 URL Rewrite 和 ARR 模块
2. 创建网站，配置反向代理规则：

```xml
<system.webServer>
  <rewrite>
    <rules>
      <rule name="ReverseProxyInboundRule1" stopProcessing="true">
        <match url="(.*)" />
        <action type="Rewrite" url="http://localhost:3000/{R:1}" />
      </rule>
    </rules>
  </rewrite>
</system.webServer>
```

### 使用 Nginx (Windows)

```nginx
server {
    listen 80;
    server_name crm.alustars.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 📊 性能优化

### 1. 构建优化

```javascript
// next.config.mjs
const nextConfig = {
  // 生产优化
  compiler: {
    removeConsole: {
      exclude: ['error', 'warn'],
    },
  },
  
  // 图片优化
  images: {
    formats: ['image/webp', 'image/avif'],
  },
  
  // 实验性优化
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/*'],
  }
}
```

### 2. 缓存策略

使用 CDN 或配置静态资源缓存：

```nginx
location /_next/static {
    expires 365d;
    add_header Cache-Control "public, immutable";
}
```

## 🔍 监控和日志

### PM2 监控

```bash
# 实时监控
pm2 monit

# Web 界面（可选）
pm2 install pm2-web
pm2 web
```

### 日志位置

- PM2 日志：`~/.pm2/logs/`
- 应用日志：`./logs/`
- Windows 事件日志（如果作为服务运行）

## 🚨 故障排除

### 常见问题

1. **端口被占用**
   ```powershell
   netstat -ano | findstr :3000
   taskkill /F /PID <PID>
   ```

2. **内存不足**
   - 增加 Node.js 内存限制：
   ```powershell
   $env:NODE_OPTIONS = "--max-old-space-size=4096"
   ```

3. **构建失败**
   - 清理缓存：
   ```bash
   yarn cache clean
   rm -rf .next
   yarn build
   ```

## 📝 部署检查清单

- [ ] 环境变量配置正确
- [ ] Supabase 连接正常
- [ ] 构建成功无错误
- [ ] 端口未被占用
- [ ] 防火墙规则已配置
- [ ] SSL 证书已配置（生产环境）
- [ ] 备份策略已设置
- [ ] 监控告警已配置

## 🔄 更新流程

1. 拉取最新代码
2. 安装依赖：`yarn install`
3. 构建应用：`yarn build`
4. 重启服务：
   - PM2：`pm2 restart alustars-crm`
   - 服务：`nssm restart AlustarsCRM`

## 📞 支持

遇到问题请查看：
- 应用日志：`./logs/`
- PM2 日志：`pm2 logs`
- Windows 事件查看器
