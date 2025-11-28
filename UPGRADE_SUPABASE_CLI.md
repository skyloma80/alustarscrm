# 升级 Supabase CLI 指南

## 🐛 当前问题
- 版本：v2.54.11
- 问题：Storage 服务迁移文件缺失 (iceberg-catalog-ids)
- 需要升级到：v2.62.10 或更高

## 🔧 升级方法

### 方法1：使用 Scoop（推荐）

```powershell
# 添加 Supabase bucket（如果还没有）
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git

# 安装/升级到最新版本
scoop install supabase

# 或者如果已安装，强制重装
scoop uninstall supabase
scoop install supabase

# 验证版本
supabase --version
```

### 方法2：手动下载

1. **访问 GitHub Releases**
   ```
   https://github.com/supabase/cli/releases/tag/v2.62.10
   ```

2. **下载 Windows 版本**
   - 文件：`supabase_windows_amd64.zip`
   - 或者：`supabase_windows_amd64.tar.gz`

3. **解压并替换**
   ```powershell
   # 查看当前安装位置
   where.exe supabase
   # 输出：C:\Windows\System32\supabase.exe
   
   # 备份旧版本
   Copy-Item C:\Windows\System32\supabase.exe C:\Windows\System32\supabase.exe.old
   
   # 解压下载的文件
   # 将新的 supabase.exe 复制到 C:\Windows\System32\
   ```

### 方法3：使用 PowerShell 脚本

```powershell
# 下载最新版本
$version = "2.62.10"
$url = "https://github.com/supabase/cli/releases/download/v$version/supabase_windows_amd64.zip"
$tempFile = "$env:TEMP\supabase_$version.zip"
$extractPath = "$env:TEMP\supabase_cli"

# 下载
Invoke-WebRequest -Uri $url -OutFile $tempFile

# 解压
Expand-Archive -Path $tempFile -DestinationPath $extractPath -Force

# 备份旧版本（需要管理员权限）
$oldPath = "C:\Windows\System32\supabase.exe"
Copy-Item $oldPath "$oldPath.backup" -Force

# 替换（需要管理员权限）
Copy-Item "$extractPath\supabase.exe" $oldPath -Force

# 清理
Remove-Item $tempFile
Remove-Item $extractPath -Recurse

Write-Host "✅ 升级完成！"
supabase --version
```

## ⚡ 快速临时方案

如果升级困难，可以：

### 1. 使用远程 Supabase 继续开发
```env
# .env.local 保持远程配置
NEXT_PUBLIC_SUPABASE_URL=https://cdsxsfrlvdmtwzfplsxy.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_remote_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_remote_service_role_key
```

### 2. 导出架构（不需要本地环境）

**选项 A：使用远程连接**
```bash
# 从 Supabase Dashboard -> Settings -> Database 获取连接字符串
pg_dump "your-remote-connection-string" \
  --schema=public \
  --schema-only \
  --no-owner \
  --no-privileges \
  --clean \
  --if-exists \
  > supabase/complete_schema_from_remote.sql
```

**选项 B：在 Dashboard 中导出**
1. 访问：https://app.supabase.com/project/cdsxsfrlvdmtwzfplsxy/editor
2. 选择 Database -> Schema
3. 右键点击 schema -> Export as SQL
4. 保存文件

### 3. 使用现有的完整架构文件
项目中已经有：
```
supabase/complete_schema.sql
```
这是之前从远程导出的完整架构，可以直接使用。

## ✅ 升级后验证

```powershell
# 检查版本
supabase --version  # 应该显示 2.62.10 或更高

# 清理旧数据
supabase stop
docker system prune -a -f

# 启动本地环境
supabase start

# 应该成功启动，显示：
# API URL: http://127.0.0.1:54421
# Studio URL: http://127.0.0.1:54423
```

## 📋 推荐流程

1. **暂时继续用远程** - 开发不受影响 ✅
2. **升级 CLI** - 使用 Scoop 或手动下载
3. **测试本地环境** - 升级后尝试 `supabase start`
4. **导出架构** - 成功后运行导出脚本

需要帮助吗？
