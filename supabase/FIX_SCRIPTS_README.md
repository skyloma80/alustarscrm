# 🔧 修复脚本使用指南

当遇到数据库问题时，使用这些脚本快速修复。

## 📋 脚本列表

### 1. complete_fix.ps1 ⭐ **推荐**

**一键修复所有问题**

```powershell
# 在项目根目录执行
.\supabase\complete_fix.ps1
```

**功能**：
- ✅ 清理 Docker 容器冲突
- ✅ 修复 Migration 版本号冲突
- ✅ 重新启动 Supabase
- ✅ 重置数据库
- ✅ 导入种子数据（可选）

**适用场景**：
- 遇到任何数据库问题
- 想要完全重新开始
- Docker 容器冲突
- Migration 版本冲突

---

### 2. fix_migration_versions.ps1

**仅修复 Migration 版本号**

```powershell
.\supabase\fix_migration_versions.ps1
```

**功能**：
- ✅ 自动检测版本冲突
- ✅ 重命名冲突的文件
- ✅ 显示修复前后对比

**适用场景**：
- 仅有 Migration 版本冲突
- 不想清理 Docker 容器

---

### 3. fix_migration_error.sql

**清空 Migration 记录**

```sql
-- 在 SQL Editor 或 psql 中执行
\i supabase/fix_migration_error.sql
```

**功能**：
- ✅ 清空 schema_migrations 表
- ✅ 允许重新运行 migrations

**适用场景**：
- 遇到 "duplicate key" 错误
- 需要重新运行 migrations

---

### 4. complete_reset.sql

**完全清空数据库**

```sql
\i supabase/complete_reset.sql
```

**功能**：
- ✅ 清空所有业务数据
- ✅ 清空配置数据
- ✅ 清空 migration 记录

**适用场景**：
- 数据库状态混乱
- 需要彻底重新开始

---

### 5. reset_and_seed.sql

**快速重置数据**

```sql
\i supabase/reset_and_seed.sql
```

**功能**：
- ✅ 清空种子数据
- ✅ 重新导入配置数据

**适用场景**：
- 日常开发清理测试数据
- 更新种子数据

---

## 🚀 快速开始

### 场景 A：遇到任何问题（推荐）

```powershell
# 一键修复
.\supabase\complete_fix.ps1
```

按提示操作，脚本会自动：
1. 检测并清理 Docker 容器
2. 修复 Migration 版本冲突
3. 重启 Supabase
4. 重置数据库
5. 导入种子数据

### 场景 B：仅修复 Migration 版本

```powershell
# 修复版本号
.\supabase\fix_migration_versions.ps1

# 然后重启
supabase stop
supabase start
supabase db reset --yes
```

### 场景 C：手动清理 Docker

```powershell
# 停止 Supabase
supabase stop

# 清理容器
docker rm -f $(docker ps -aq --filter "name=supabase")

# 重新启动
supabase start
```

---

## ❓ 常见错误及解决方案

### 错误 1: Docker 容器冲突

```
Error: The container name "/supabase_vector_WedoCRM" is already in use
```

**解决**：
```powershell
.\supabase\complete_fix.ps1
# 或
docker rm -f supabase_vector_WedoCRM
```

---

### 错误 2: Migration 版本冲突

```
ERROR: duplicate key value violates unique constraint "schema_migrations_pkey"
Key (version)=(003) already exists.
```

**解决**：
```powershell
.\supabase\complete_fix.ps1
# 或
.\supabase\fix_migration_versions.ps1
```

---

### 错误 3: unknown flag: --force

```
unknown flag: --force
```

**原因**：`supabase db reset` 没有 `--force` 参数

**正确命令**：
```powershell
supabase db reset --yes
```

---

### 错误 4: psql 命令不存在

```
psql: command not found
```

**解决**：
1. 安装 PostgreSQL 客户端
2. 或在 Supabase Dashboard 的 SQL Editor 中手动执行 SQL 文件

---

## 📝 验证修复结果

### 1. 检查 Supabase 状态

```powershell
supabase status
```

应该显示所有服务都在运行。

### 2. 检查 Migrations

访问：http://localhost:54323

在 SQL Editor 中执行：
```sql
SELECT * FROM supabase_migrations.schema_migrations 
ORDER BY version;
```

应该看到所有 migration 都已应用，且版本号连续。

### 3. 检查数据

```sql
-- 配置数据
SELECT COUNT(*) FROM ports;          -- 应该有 12
SELECT COUNT(*) FROM incoterms;      -- 应该有 11

-- 种子数据
SELECT COUNT(*) FROM suppliers;      -- 应该有 10
SELECT COUNT(*) FROM customers;      -- 应该有 10
```

### 4. 访问应用

- Supabase Studio: http://localhost:54323
- 应用: http://localhost:3000 (如果已启动)

---

## 🎓 最佳实践

1. **遇到问题先用 complete_fix.ps1**
   - 最全面的解决方案
   - 交互式，安全

2. **定期清理开发环境**
   ```powershell
   supabase db reset --yes
   ```

3. **修改 Migration 前先备份**
   ```powershell
   supabase db dump > backup.sql
   ```

4. **保持 Migration 版本号连续**
   - 新建 migration 时检查最大版本号
   - 避免手动创建重复版本

---

## 🔒 安全提示

- ✅ **开发环境**：随意使用这些脚本
- ⚠️ **测试环境**：使用前通知团队
- ❌ **生产环境**：绝对不要使用！

---

## 📞 获取帮助

如果脚本无法解决问题：

1. 查看详细错误信息
2. 运行 `supabase start --debug`
3. 检查 Docker 日志：`docker logs <container_name>`
4. 查看完整文档：[database-reset-guide.md](../../docs/database-reset-guide.md)

---

**最后更新**：2024-11-11
