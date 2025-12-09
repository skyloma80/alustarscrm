# 🐳 Docker 生产环境部署指南

## 目录
- [前置要求](#前置要求)
- [快速开始](#快速开始)
- [开机自动启动](#开机自动启动)
- [常用命令](#常用命令)
- [故障排查](#故障排查)
- [备份与恢复](#备份与恢复)

---

## 前置要求

### 1. 安装 Docker Desktop
- 下载：https://www.docker.com/products/docker-desktop/
- 安装后重启电脑
- 启动 Docker Desktop

### 2. 配置环境变量
```bash
# 复制生产环境配置
cp .env.production.example .env.production

# 编辑配置文件
notepad .env.production
```

**必须修改的配置**：
- `JWT_SECRET` - JWT 密钥（生成：`openssl rand -base64 32`）
- `POSTGRES_PASSWORD` - 数据库密码（强密码）
- `REALTIME_SECRET_KEY_BASE` - Realtime 密钥
- `API_EXTERNAL_URL` - 外部访问地址
- `SITE_URL` - 网站地址

---

## 快速开始

### 🚀 首次部署

```powershell
# 1. 进入项目目录
cd D:\AlustarsCRM

# 2. 构建镜像
docker-compose -f docker-compose.prod.yml build

# 3. 启动所有服务
docker-compose -f docker-compose.prod.yml --env-file .env.production up -d

# 4. 查看服务状态
docker-compose -f docker-compose.prod.yml ps

# 5. 查看日志
docker-compose -f docker-compose.prod.yml logs -f
```

### 📊 访问服务

| 服务 | 地址 | 说明 |
|------|------|------|
| **CRM 系统** | http://192.168.0.100:3000 | Next.js 应用 |
| **Supabase API** | http://192.168.0.100:54321 | REST API |
| **Supabase Studio** | http://192.168.0.100:54323 | 数据库管理界面 |
| **PostgreSQL** | `192.168.0.100:54322` | 数据库连接 |

### 🌐 启用 Cloudflared 隧道（可选）

```powershell
# 启动包含 cloudflared 的完整服务
docker-compose -f docker-compose.prod.yml --profile with-tunnel --env-file .env.production up -d
```

---

## 开机自动启动

### 方法 1：使用 NSSM（推荐）⭐

#### 1. 安装 NSSM
```powershell
# 下载 NSSM
# https://nssm.cc/download

# 解压到 C:\nssm
# 添加到系统 PATH：C:\nssm\win64
```

#### 2. 运行安装脚本
```powershell
# 以管理员身份运行
.\scripts\install-windows-service.ps1
```

#### 3. 安装服务
```powershell
# 安装服务
nssm install AlustarsCRM "D:\AlustarsCRM\scripts\start-service.bat"

# 配置服务
nssm set AlustarsCRM DisplayName "AlustarsCRM Docker Service"
nssm set AlustarsCRM Description "AlustarsCRM CRM 系统 (Next.js + Supabase)"
nssm set AlustarsCRM Start SERVICE_AUTO_START

# 启动服务
nssm start AlustarsCRM

# 查看服务状态
nssm status AlustarsCRM
```

#### 4. 管理服务
```powershell
# 启动服务
nssm start AlustarsCRM

# 停止服务
nssm stop AlustarsCRM

# 重启服务
nssm restart AlustarsCRM

# 卸载服务
nssm remove AlustarsCRM confirm
```

### 方法 2：Windows 任务计划程序

1. 打开任务计划程序：`Win + R` → `taskschd.msc`
2. 创建基本任务
3. 名称：`AlustarsCRM Docker Service`
4. 触发器：**计算机启动时**
5. 操作：**启动程序**
   - 程序：`D:\AlustarsCRM\scripts\start-service.bat`
6. 高级设置：
   - ✅ 延迟启动 30 秒（等待 Docker Desktop）
   - ✅ 以最高权限运行

---

## 常用命令

### 🎛️ 服务管理

```powershell
# 启动所有服务
docker-compose -f docker-compose.prod.yml up -d

# 停止所有服务
docker-compose -f docker-compose.prod.yml down

# 重启所有服务
docker-compose -f docker-compose.prod.yml restart

# 查看服务状态
docker-compose -f docker-compose.prod.yml ps

# 查看资源占用
docker stats
```

### 📝 日志查看

```powershell
# 查看所有服务日志
docker-compose -f docker-compose.prod.yml logs -f

# 查看特定服务日志
docker-compose -f docker-compose.prod.yml logs -f nextjs
docker-compose -f docker-compose.prod.yml logs -f supabase-db

# 查看最近 100 行日志
docker-compose -f docker-compose.prod.yml logs --tail=100
```

### 🔧 服务操作

```powershell
# 重启单个服务
docker-compose -f docker-compose.prod.yml restart nextjs

# 重新构建并启动
docker-compose -f docker-compose.prod.yml up -d --build

# 强制重新创建容器
docker-compose -f docker-compose.prod.yml up -d --force-recreate

# 进入容器
docker exec -it alustarscrm-nextjs sh
docker exec -it alustarscrm-supabase-db psql -U postgres
```

### 🧹 清理

```powershell
# 停止并删除容器
docker-compose -f docker-compose.prod.yml down

# 删除容器和数据卷（⚠️ 会删除数据）
docker-compose -f docker-compose.prod.yml down -v

# 清理未使用的镜像
docker image prune -a

# 清理所有未使用的资源
docker system prune -a --volumes
```

---

## 故障排查

### 🔍 常见问题

#### 1. 服务无法启动

```powershell
# 查看详细错误信息
docker-compose -f docker-compose.prod.yml logs

# 检查端口占用
netstat -ano | findstr "3000"
netstat -ano | findstr "54321"

# 重启 Docker Desktop
```

#### 2. 数据库连接失败

```powershell
# 检查数据库状态
docker-compose -f docker-compose.prod.yml ps supabase-db

# 查看数据库日志
docker-compose -f docker-compose.prod.yml logs supabase-db

# 测试数据库连接
docker exec -it alustarscrm-supabase-db psql -U postgres -c "SELECT version();"
```

#### 3. Next.js 构建失败

```powershell
# 清除构建缓存
docker-compose -f docker-compose.prod.yml build --no-cache nextjs

# 查看构建日志
docker-compose -f docker-compose.prod.yml build nextjs
```

#### 4. 内存/CPU 占用过高

```powershell
# 查看资源占用
docker stats

# 限制容器资源（修改 docker-compose.prod.yml）
services:
  nextjs:
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 1G
```

---

## 备份与恢复

### 💾 数据备份

```powershell
# 1. 备份数据库
docker exec alustarscrm-supabase-db pg_dump -U postgres postgres > backup-$(Get-Date -Format "yyyy-MM-dd").sql

# 2. 备份数据卷
docker-compose -f docker-compose.prod.yml down
Copy-Item -Recurse .\supabase\.volumes\ .\backups\volumes-$(Get-Date -Format "yyyy-MM-dd")\

# 3. 备份上传文件
Copy-Item -Recurse .\supabase\.volumes\storage\ .\backups\storage-$(Get-Date -Format "yyyy-MM-dd")\
```

### 📥 数据恢复

```powershell
# 1. 停止服务
docker-compose -f docker-compose.prod.yml down

# 2. 恢复数据库
docker-compose -f docker-compose.prod.yml up -d supabase-db
docker exec -i alustarscrm-supabase-db psql -U postgres postgres < backup-2024-12-09.sql

# 3. 恢复数据卷
Remove-Item -Recurse .\supabase\.volumes\
Copy-Item -Recurse .\backups\volumes-2024-12-09\ .\supabase\.volumes\

# 4. 重启所有服务
docker-compose -f docker-compose.prod.yml up -d
```

---

## 性能优化

### 🚀 优化建议

1. **启用 Docker BuildKit**
   ```powershell
   # 添加到环境变量
   $env:DOCKER_BUILDKIT=1
   ```

2. **使用 Docker Compose V2**
   ```powershell
   # 启用 Docker Compose V2
   docker compose version
   ```

3. **配置 Docker Desktop 资源**
   - 打开 Docker Desktop → Settings → Resources
   - CPU：至少 4 核
   - 内存：至少 8GB
   - 磁盘：至少 50GB

4. **定期清理**
   ```powershell
   # 每周运行一次
   docker system prune -a --volumes
   ```

---

## 监控

### 📊 Portainer（可选）

```powershell
# 安装 Portainer（Docker 可视化管理）
docker volume create portainer_data
docker run -d -p 9000:9000 --name portainer --restart=always -v /var/run/docker.sock:/var/run/docker.sock -v portainer_data:/data portainer/portainer-ce

# 访问：http://localhost:9000
```

---

## 安全建议

1. ✅ 修改默认密码（数据库、JWT 密钥等）
2. ✅ 定期备份数据
3. ✅ 启用防火墙规则
4. ✅ 使用 HTTPS（通过 cloudflared 或 Nginx）
5. ✅ 定期更新 Docker 镜像
6. ✅ 限制容器资源使用

---

## 更新应用

```powershell
# 1. 拉取最新代码
git pull

# 2. 重新构建
docker-compose -f docker-compose.prod.yml build

# 3. 滚动更新（零停机）
docker-compose -f docker-compose.prod.yml up -d --no-deps --build nextjs

# 4. 验证
docker-compose -f docker-compose.prod.yml ps
```

---

## 支持

- 📧 技术支持：support@alustars.com
- 📚 文档：`/docs`
- 🐛 问题反馈：GitHub Issues
