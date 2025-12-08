# Cloudflared 快速开始指南

## 🚀 5分钟快速部署

### 当前配置概览
```
域名: alustarscrm.site
子域名: db.alustarscrm.site
Tunnel ID: e4f0f922-3a3e-4a44-9d82-08899dbca56f
```

---

## 📥 1. 安装 cloudflared

### Windows
```powershell
# 下载
https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe

# 验证
cloudflared --version
```

---

## 🔑 2. 复制配置文件

从旧电脑复制到新电脑：

**文件1**: `config.yml`
```
位置: C:\Users\{用户名}\.cloudflared\config.yml
```

**文件2**: 凭证文件
```
位置: C:\Users\{用户名}\.cloudflared\e4f0f922-3a3e-4a44-9d82-08899dbca56f.json
```

**⚠️ 重要**: 修改 `config.yml` 第2行的用户名为你的用户名！

---

## ▶️ 3. 启动本地服务

```powershell
# 启动 CRM (端口 3000)
cd D:\AlustarsCRM
yarn dev

# 启动 Supabase (端口 54421) - 如需要
supabase start
```

---

## 🌐 4. 启动 Tunnel

```powershell
# 测试运行
cloudflared tunnel run alustars-crm-tunnel

# 安装为服务（开机自启）
cloudflared service install
net start cloudflared
```

---

## ✅ 5. 测试访问

- https://alustarscrm.site (CRM 系统)
- https://db.alustarscrm.site (Supabase)

---

## 🔧 常用命令

```powershell
# 查看所有 tunnel
cloudflared tunnel list

# 查看 tunnel 信息
cloudflared tunnel info alustars-crm-tunnel

# 验证配置
cloudflared tunnel ingress validate

# 测试特定 URL
cloudflared tunnel ingress rule https://alustarscrm.site

# 查看调试日志
cloudflared tunnel run alustars-crm-tunnel --loglevel debug
```

---

## ❌ 快速故障排查

| 问题 | 解决方案 |
|------|---------|
| 502 错误 | 检查本地服务是否运行: `http://localhost:3000` |
| DNS 错误 | 清除缓存: `ipconfig /flushdns` |
| Tunnel 启动失败 | 检查凭证文件路径是否正确 |
| 服务无法启动 | 以管理员权限重新安装服务 |

---

## 📋 部署检查清单

- [ ] cloudflared 已安装
- [ ] 配置文件已复制
- [ ] 用户名路径已修改
- [ ] 本地服务已启动 (3000, 54421)
- [ ] Tunnel 手动启动成功
- [ ] 外部访问测试通过
- [ ] 已安装为 Windows 服务
- [ ] 服务已设置自动启动

---

## 🔄 更新 Cloudflared

```powershell
cloudflared update
```

---

**需要详细说明？** 查看完整文档: `docs/cloudflared-deployment.md`
