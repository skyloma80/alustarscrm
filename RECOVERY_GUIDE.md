# 数据库恢复指南

## 📦 备份信息

**备份时间**: 2025-12-07 22:11:00  
**备份位置**: `backups/20251207_221100/`  
**Git Commit**: 查看当前提交历史

## 🔄 恢复方法

### 方法1: 使用 Git 回滚代码

如果新的迁移有问题，可以回滚到这个提交：

```powershell
# 查看提交历史
git log --oneline -5

# 回滚到备份前的状态
git reset --hard HEAD~2

# 或回滚到特定提交
git reset --hard <commit-hash>
```

### 方法2: 恢复数据库数据

```powershell
# 1. 进入备份目录
cd backups\20251207_221100

# 2. 查看恢复说明
cat RESTORE_INSTRUCTIONS.md

# 3. 重置数据库schema
supabase db reset

# 4. 导入备份数据（可选）
# 参考 RESTORE_INSTRUCTIONS.md 中的详细步骤
```

### 方法3: 修复 Auth Schema 问题

如果遇到 `refresh_tokens.parent` 字段缺失错误：

```powershell
# 执行修复脚本
$env:PGPASSWORD = "postgres"
psql -h localhost -p 54422 -U postgres -d postgres -f scripts\fix-auth-schema.sql
Remove-Item Env:\PGPASSWORD
```

## 📊 当前状态

### 已提交的改动

1. **数据库导出工具** (Commit 1)
   - 53个表的schema文件
   - 001-053按依赖顺序的迁移文件
   - 完整的备份脚本

2. **配置更新** (Commit 2)
   - AI配置更新
   - 文件路径工具更新
   - 存储桶迁移更新

### 备份内容

```
backups/20251207_221100/
├── data/
│   ├── customers.csv (所有53个表的数据)
│   ├── orders.csv
│   └── ...
├── schema_export.sql (参考用schema)
├── RESTORE_INSTRUCTIONS.md (详细恢复说明)
└── full_backup.sql (如果使用pg_dump生成)
```

## ⚠️ 重要提示

### 测试新迁移前

1. ✅ 数据已备份 (backups/20251207_221100/)
2. ✅ 代码已提交 (可通过git回滚)
3. ✅ 有恢复脚本 (scripts/fix-auth-schema.sql)

### 如果迁移失败

**不要慌！** 你有三层保护：

1. **Git 历史**: 可以回滚代码
2. **数据备份**: 可以恢复数据
3. **Fix 脚本**: 可以修复特定问题

### 推荐测试流程

```powershell
# 1. 创建测试分支
git checkout -b test-new-migrations

# 2. 测试迁移
supabase db reset

# 3. 如果成功
git checkout main
git merge test-new-migrations

# 4. 如果失败
git checkout main
git branch -D test-new-migrations
# 然后使用上面的恢复方法
```

## 📞 快速恢复命令

### 场景1: 代码问题，需要回滚

```powershell
git reset --hard HEAD~2
```

### 场景2: 数据丢失，需要恢复

```powershell
cd backups\20251207_221100
# 查看 RESTORE_INSTRUCTIONS.md
```

### 场景3: Auth表错误

```powershell
psql -h localhost -p 54422 -U postgres -d postgres -f scripts\fix-auth-schema.sql
```

### 场景4: 完全重置

```powershell
# 1. 回滚代码
git reset --hard HEAD~2

# 2. 重置数据库
supabase db reset

# 3. 恢复数据（如需要）
cd backups\20251207_221100
# 按照 RESTORE_INSTRUCTIONS.md 导入
```

## 🔍 验证恢复

恢复后验证：

```powershell
# 1. 检查数据库连接
supabase status

# 2. 检查表是否存在
psql -h localhost -p 54422 -U postgres -d postgres -c "\dt"

# 3. 检查数据
psql -h localhost -p 54422 -U postgres -d postgres -c "SELECT COUNT(*) FROM customers;"

# 4. 启动应用测试
npm run dev
```

## 📝 记录

测试时间: _______________  
测试结果: ⬜ 成功 ⬜ 失败  
问题描述: _______________  
解决方法: _______________  
