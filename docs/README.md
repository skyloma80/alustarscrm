# AlustarsCRM 项目文档

## 📚 文档索引

### Cloudflare Tunnel 部署文档

#### 1. [完整部署文档](./cloudflared-deployment.md)
**适用场景**: 首次部署或需要详细了解每个步骤

包含内容：
- ✅ 完整的准备工作说明
- ✅ 详细的安装步骤（Windows/Mac/Linux）
- ✅ Cloudflare 账号和域名配置
- ✅ DNS 配置详解
- ✅ 故障排查指南
- ✅ 安全注意事项
- ✅ 高级配置示例

**预计阅读时间**: 20-30 分钟

---

#### 2. [快速开始指南](./cloudflared-quick-start.md)
**适用场景**: 在新电脑上快速部署（已有配置文件）

包含内容：
- ⚡ 5分钟快速部署流程
- ⚡ 当前配置概览
- ⚡ 常用命令速查
- ⚡ 快速故障排查
- ⚡ 部署检查清单

**预计阅读时间**: 5 分钟

---

## 🏗️ 项目架构

```
AlustarsCRM 系统
├─ 前端: Next.js 15 (App Router)
├─ 数据库: Supabase (PostgreSQL)
├─ 部署: Cloudflare Tunnel
└─ 域名:
   ├─ alustarscrm.site (主应用)
   └─ db.alustarscrm.site (数据库管理)
```

---

## 🌐 访问地址

### 生产环境
- **主应用**: https://alustarscrm.site
- **数据库管理**: https://db.alustarscrm.site

### 本地开发
- **主应用**: http://localhost:3000
- **Supabase Studio**: http://localhost:54421

---

## 🚀 快速启动

### 启动开发服务器
```powershell
# 1. 启动 Next.js
cd D:\AlustarsCRM
yarn dev

# 2. 启动 Supabase (如需要)
supabase start

# 3. 启动 Cloudflare Tunnel
cloudflared tunnel run alustars-crm-tunnel
```

---

## 📁 项目结构

```
D:\AlustarsCRM\
├─ app/                      # Next.js 应用目录
│  ├─ dashboard/            # 仪表板
│  ├─ customers/            # 客户管理
│  ├─ suppliers/            # 供应商管理
│  ├─ products/             # 产品管理
│  ├─ quotations/           # 报价管理
│  ├─ orders/               # 订单管理
│  ├─ service-providers/    # 服务商管理
│  └─ settings/             # 系统设置
├─ components/              # React 组件
│  ├─ ui/                   # UI 组件库
│  ├─ layout/               # 布局组件
│  └─ settings/             # 设置页面组件
├─ lib/                     # 工具库
│  ├─ supabase/            # Supabase 客户端
│  └─ constants/           # 常量定义
├─ docs/                    # 项目文档
│  ├─ README.md            # 文档索引（本文件）
│  ├─ cloudflared-deployment.md  # Cloudflare Tunnel 完整部署文档
│  └─ cloudflared-quick-start.md # 快速开始指南
└─ public/                  # 静态资源
```

---

## 🛠️ 技术栈

### 前端
- **框架**: Next.js 15+ (App Router)
- **语言**: TypeScript 5+
- **UI 组件**: shadcn/ui + Radix UI
- **样式**: Tailwind CSS
- **图标**: Lucide React
- **状态管理**: React Hooks

### 后端
- **数据库**: Supabase (PostgreSQL)
- **认证**: Supabase Auth
- **API**: Next.js API Routes
- **实时通信**: Supabase Realtime

### 部署
- **隧道服务**: Cloudflare Tunnel (cloudflared)
- **CDN**: Cloudflare Global Network
- **SSL/TLS**: Cloudflare 自动证书

---

## 📞 技术支持

### Cloudflare Tunnel 问题
参考文档：
1. [完整部署文档](./cloudflared-deployment.md) - 查看故障排查章节
2. [快速开始指南](./cloudflared-quick-start.md) - 查看快速故障排查表

### 外部资源
- Cloudflare 官方文档: https://developers.cloudflare.com/cloudflare-one/
- Cloudflare 社区: https://community.cloudflare.com/
- cloudflared GitHub: https://github.com/cloudflare/cloudflared

---

## 📝 更新日志

### 2024-12-08
- ✅ 创建 Cloudflare Tunnel 完整部署文档
- ✅ 创建快速开始指南
- ✅ 创建文档索引 (README)

---

## 🔜 待添加文档

- [ ] 数据库设计文档
- [ ] API 接口文档
- [ ] 开发规范文档
- [ ] 测试文档
- [ ] 备份和恢复指南

---

**文档维护**: 请保持文档与实际代码同步更新
