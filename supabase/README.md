# Supabase 数据库配置

本目录包含 AluStartsCRM 项目的数据库配置和迁移文件。

## 📁 目录结构

```
supabase/
├── config.toml           # Supabase 项目配置
├── migrations/           # 数据库迁移文件
│   ├── 001_initial_schema_complete.sql
│   ├── 002_initial_schema_part2.sql
│   ├── 003_add_config_tables_rls.sql
│   └── ...
└── seeds/                # 种子数据
    ├── README.md         # 种子数据说明
    ├── config_data.sql   # 配置数据
    ├── suppliers_data.sql # 供应商数据
    ├── customers_data.sql # 客户数据
    ├── import_seeds.bat  # 导入脚本
    └── quick_import.bat  # 快速导入
```

## 🚀 快速开始

### 1. 启动本地开发环境

```bash
# 启动 Supabase
supabase start

# 访问 Supabase Studio
# http://localhost:54323
```

### 2. 重置数据库

```bash
# 重置到最新迁移
supabase db reset --yes
```

### 3. 导入种子数据

```cmd
# 进入 seeds 目录
cd supabase\seeds

# 运行导入脚本
import_seeds.bat
```

## 📋 常用命令

### 数据库管理

```bash
# 查看状态
supabase status

# 停止服务
supabase stop

# 重置数据库
supabase db reset --yes

# 查看差异
supabase db diff
```

### 迁移管理

```bash
# 创建新迁移
supabase migration new <migration_name>

# 应用迁移
supabase db reset

# 查看迁移历史
supabase migration list
```

## 📖 详细文档

- **种子数据说明**: [seeds/README.md](./seeds/README.md)
- **数据库重置指南**: [docs/database-reset-guide.md](../docs/database-reset-guide.md)
- **Supabase 官方文档**: https://supabase.com/docs

## 🔧 开发工作流

### 日常开发

1. 修改代码
2. 测试功能
3. 如需重置数据：`supabase db reset --yes`
4. 重新导入种子数据：`cd seeds && import_seeds.bat`

### 添加新功能

1. 创建新迁移：`supabase migration new add_feature_name`
2. 编写 SQL
3. 测试：`supabase db reset --yes`
4. 提交代码

### 修改数据结构

1. **永远不要修改已有的迁移文件**
2. 创建新迁移来修改结构
3. 在新迁移中使用 `ALTER TABLE`

## ⚠️ 注意事项

### ✅ 应该做的

- ✅ 使用 `supabase db reset` 重置数据库
- ✅ 创建新迁移来修改结构
- ✅ 定期备份重要数据
- ✅ 在提交前测试迁移

### ❌ 不应该做的

- ❌ 不要修改已有的迁移文件
- ❌ 不要手动修改数据库结构
- ❌ 不要跳过迁移版本号
- ❌ 不要在生产环境使用 `db reset`

## 🌱 种子数据

种子数据包含：
- **配置数据**: 港口、贸易术语、运输方式等
- **供应商数据**: 10 家供应商及 17 个联系人
- **客户数据**: 10 个客户及 18 个联系人

详见 [seeds/README.md](./seeds/README.md)

## 🔗 相关链接

- [Supabase CLI 文档](https://supabase.com/docs/guides/cli)
- [PostgreSQL 文档](https://www.postgresql.org/docs/)
- [项目文档](../docs/)
