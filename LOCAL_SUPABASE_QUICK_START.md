# 本地 Supabase 快速启动指南

## ⚠️ 当前问题
Storage 服务迁移文件缺失导致启动失败。

## 🔧 解决方案

### 方案1：升级 Supabase CLI（推荐）

当前版本有 bug，建议升级到最新版本：

```powershell
# 使用 Scoop 升级（如果用 Scoop 安装的）
scoop update supabase

# 使用 npm 升级（如果用 npm 安装的）
npm update -g supabase

# 使用 Chocolatey 升级（如果用 Chocolatey 安装的）
choco upgrade supabase
```

升级后：
```powershell
supabase --version  # 应该显示 v2.62.10 或更高
supabase start
```

### 方案2：清理并重新初始化

```powershell
# 完全清理
supabase stop
docker volume prune -f
docker system prune -f

# 重新初始化
supabase init --force
supabase start
```

### 方案3：使用远程 Supabase + Dashboard 导出

如果本地问题难以解决，可以：

1. **在远程数据库应用迁移**
   - 已通过 `supabase db push` 完成
   
2. **在 Supabase Dashboard 导出架构**
   ```
   https://app.supabase.com/project/cdsxsfrlvdmtwzfplsxy/sql/new
   ```

3. **执行导出命令**
   ```sql
   -- 在 SQL Editor 执行
   SELECT schema_name 
   FROM information_schema.schemata;
   
   -- 然后使用 Dashboard 的 Export 功能
   ```

4. **或使用 pg_dump 连接远程**
   ```bash
   # 从远程项目 Settings -> Database 获取连接字符串
   pg_dump "your-remote-connection-string" \
     --schema=public \
     --schema-only \
     --no-owner \
     --no-privileges \
     > supabase/complete_schema_remote.sql
   ```

## 📋 临时解决方案

由于本地 Storage 服务问题，建议：

1. **继续使用远程 Supabase** 进行开发
   - `.env.local` 保持远程配置
   - RLS 策略已在远程修复

2. **通过 SQL Editor 导出架构**
   - 访问：https://app.supabase.com/project/cdsxsfrlvdmtwzfplsxy/editor
   - Database -> Schema
   - 右键 -> Export as SQL

3. **等待 CLI 升级后再使用本地环境**

## ✅ 验证

升级并启动成功后：

```bash
# 查看状态
supabase status

# 应用迁移
supabase db reset

# 导出架构
pg_dump "postgresql://postgres:postgres@127.0.0.1:54422/postgres" \
  --schema=public \
  --schema-only \
  --clean \
  --if-exists \
  > supabase/complete_schema_local.sql
```

## 💡 推荐：直接使用已有的 complete_schema.sql

项目中已有完整的架构文件：
```
supabase/complete_schema.sql
```

这个文件由之前的导出脚本生成，包含所有迁移的完整结果。可以直接使用它作为参考。
