# 项目脚本说明

本目录包含用于管理和部署 AlustarsCRM 系统的自动化脚本。

---

## 📂 脚本列表

### 1. `start-all-services.ps1` - 一键启动服务
**用途**: 快速启动项目所需的所有服务

**功能**:
- 🚀 启动 Next.js 开发服务器
- 🗄️ 启动 Supabase 本地环境
- 🌐 启动 Cloudflare Tunnel

**使用方法**:
```powershell
cd D:\AlustarsCRM\scripts
.\start-all-services.ps1
```

**选项说明**:
- 选项 1: 仅启动 Next.js
- 选项 2: Next.js + Cloudflare Tunnel
- 选项 3: 全部服务（Next.js + Supabase + Tunnel）
- 选项 4: 仅启动 Cloudflare Tunnel

---

### 2. `backup-cloudflared-config.ps1` - 备份配置
**用途**: 备份 Cloudflare Tunnel 配置文件

**备份内容**:
- ✅ config.yml (配置文件)
- ✅ *.json (凭证文件)
- ✅ README.txt (说明文件)

**使用方法**:
```powershell
cd D:\AlustarsCRM\scripts
.\backup-cloudflared-config.ps1
```

**备份位置**:
```
D:\AlustarsCRM\backups\cloudflared\{时间戳}\
```

**何时使用**:
- 🔄 在更换电脑之前
- 💾 定期备份（建议每月）
- 🔧 在修改配置之前

---

### 3. `restore-cloudflared-config.ps1` - 恢复配置
**用途**: 从备份恢复 Cloudflare Tunnel 配置

**恢复到**:
```
C:\Users\{用户名}\.cloudflared\
```

**使用方法**:

**方法1: 交互式选择**
```powershell
cd D:\AlustarsCRM\scripts
.\restore-cloudflared-config.ps1
```
脚本会列出所有可用的备份，让你选择

**方法2: 指定备份路径**
```powershell
.\restore-cloudflared-config.ps1 -BackupPath "D:\AlustarsCRM\backups\cloudflared\2024-12-08_23-30-00"
```

**重要提醒**:
- ⚠️ 恢复后必须修改 `config.yml` 中的用户名路径
- ⚠️ 需要手动编辑 `credentials-file` 行

---

## 🚀 典型使用场景

### 场景1: 日常开发
```powershell
# 启动所有服务
.\start-all-services.ps1
# 选择选项 3（全部服务）
```

### 场景2: 更换电脑前
```powershell
# 1. 备份配置
.\backup-cloudflared-config.ps1

# 2. 将备份文件夹复制到 U 盘或云盘
# 位置: D:\AlustarsCRM\backups\cloudflared\
```

### 场景3: 在新电脑上部署
```powershell
# 1. 复制整个项目到新电脑
# 2. 安装 cloudflared
# 3. 恢复配置
.\restore-cloudflared-config.ps1

# 4. 修改 config.yml 中的用户名
# 5. 启动服务
.\start-all-services.ps1
```

### 场景4: 仅公开访问
```powershell
# 不需要本地开发，只启动 Tunnel
.\start-all-services.ps1
# 选择选项 4（仅 Tunnel）

# 前提: Next.js 和 Supabase 已在其他终端启动
```

---

## 📋 脚本依赖

### 必需工具
- ✅ **PowerShell 5.1+** (Windows 自带)
- ✅ **cloudflared** (用于 Tunnel)
  - 下载: https://github.com/cloudflare/cloudflared/releases
- ✅ **Node.js & Yarn** (用于 Next.js)
- ✅ **Supabase CLI** (可选，用于本地数据库)

### 检查工具是否安装
```powershell
# 检查 PowerShell 版本
$PSVersionTable.PSVersion

# 检查 cloudflared
cloudflared --version

# 检查 Node.js
node --version

# 检查 Yarn
yarn --version

# 检查 Supabase CLI
supabase --version
```

---

## ⚙️ 脚本配置

### 修改项目路径
如果你的项目不在 `D:\AlustarsCRM`，需要修改以下脚本：

**start-all-services.ps1**:
```powershell
$projectDir = "D:\AlustarsCRM"  # 修改这里
```

**backup-cloudflared-config.ps1**:
```powershell
$backupDir = "D:\AlustarsCRM\backups\cloudflared"  # 修改这里
```

**restore-cloudflared-config.ps1**:
```powershell
$backupRootDir = "D:\AlustarsCRM\backups\cloudflared"  # 修改这里
```

---

## 🔐 安全注意事项

### 备份文件安全
- ⚠️ **凭证文件包含敏感信息**，不要上传到公开仓库
- 🔒 备份时建议加密存储
- 💾 定期清理旧备份

### 脚本执行策略
如果 PowerShell 提示"无法加载脚本"，运行：
```powershell
# 临时允许（当前会话）
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

# 永久允许（需管理员权限）
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

---

## 🐛 故障排查

### 问题1: 脚本无法运行
**错误**: "因为在此系统上禁止运行脚本"

**解决**:
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

### 问题2: cloudflared 命令不存在
**错误**: "cloudflared: 无法将"cloudflared"项识别为 cmdlet、函数、脚本文件或可运行程序的名称"

**解决**:
1. 检查 cloudflared 是否已安装
2. 将 cloudflared.exe 添加到 PATH 环境变量

### 问题3: 备份目录不存在
**错误**: 备份脚本提示目录不存在

**解决**:
```powershell
# 手动创建备份目录
New-Item -ItemType Directory -Path "D:\AlustarsCRM\backups\cloudflared" -Force
```

### 问题4: 恢复后无法启动
**原因**: config.yml 中的用户名路径未修改

**解决**:
1. 打开 `C:\Users\{用户名}\.cloudflared\config.yml`
2. 修改第2行的用户名为当前用户
3. 保存后重新启动

---

## 📞 获取帮助

### 查看详细文档
- **完整部署文档**: `D:\AlustarsCRM\docs\cloudflared-deployment.md`
- **快速开始指南**: `D:\AlustarsCRM\docs\cloudflared-quick-start.md`
- **文档索引**: `D:\AlustarsCRM\docs\README.md`

### 外部资源
- Cloudflare 官方文档: https://developers.cloudflare.com/cloudflare-one/
- cloudflared GitHub: https://github.com/cloudflare/cloudflared
- PowerShell 文档: https://docs.microsoft.com/en-us/powershell/

---

## 📝 更新日志

### 2024-12-08
- ✅ 创建一键启动脚本 (start-all-services.ps1)
- ✅ 创建配置备份脚本 (backup-cloudflared-config.ps1)
- ✅ 创建配置恢复脚本 (restore-cloudflared-config.ps1)
- ✅ 创建脚本说明文档 (README.md)

---

**维护者**: 请保持脚本与项目同步更新
