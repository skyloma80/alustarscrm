# 数据库结构导出说明

## 🎯 可用的导出方法

### 1. 完整架构导出（已生成）
```bash
node scripts/export-complete-schema.js
```
**输出**: `supabase/complete_schema.sql` (176 KB)
**内容**: 所有迁移文件的完整合并版本

### 2. 使用 Supabase CLI 实时导出
```bash
# 前提：需要先链接到项目
supabase link --project-ref your-project-ref

# 导出完整架构（包括数据）
supabase db dump -f schema_with_data.sql

# 仅导出架构（不含数据）
supabase db dump --schema-only -f schema_only.sql

# 导出特定 schema
supabase db dump --schema public --schema auth -f custom_schema.sql
```

### 3. 使用 pg_dump（直接连接数据库）
```bash
# 获取数据库连接字符串（从 Supabase Dashboard - Project Settings - Database）
pg_dump "postgresql://postgres:[password]@[host]:5432/postgres" \
  --schema-only \
  --no-owner \
  --no-acl \
  -f database_schema.sql
```

### 4. 使用 Supabase Dashboard
1. 登录 [Supabase Dashboard](https://app.supabase.com)
2. 选择项目
3. 进入 **SQL Editor**
4. 运行查询：
```sql
-- 查看所有表
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- 获取单个表的创建语句
SELECT 
  'CREATE TABLE ' || table_name || ' (' ||
  string_agg(
    column_name || ' ' || data_type ||
    CASE 
      WHEN character_maximum_length IS NOT NULL 
      THEN '(' || character_maximum_length || ')' 
      ELSE '' 
    END,
    ', '
  ) || ');' as create_statement
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'your_table_name'
GROUP BY table_name;
```

## 📊 导出内容对比

| 方法 | 完整性 | 实时性 | 包含数据 | 易用性 |
|------|--------|--------|----------|--------|
| export-complete-schema.js | ✅ | ❌ | ❌ | ⭐⭐⭐⭐⭐ |
| supabase db dump | ✅ | ✅ | 可选 | ⭐⭐⭐⭐ |
| pg_dump | ✅ | ✅ | 可选 | ⭐⭐⭐ |
| Dashboard SQL | 部分 | ✅ | ❌ | ⭐⭐ |

## 🔧 自定义导出

### 生成纯净建表语句（无注释）
修改 `export-complete-schema.js`，添加注释过滤：
```javascript
const content = fs.readFileSync(filePath, 'utf8')
  .split('\n')
  .filter(line => !line.trim().startsWith('--'))
  .join('\n');
```

### 生成模块化架构
创建按功能分组的多个 SQL 文件：
- `01_base_and_auth.sql` - 基础和认证
- `02_business_config.sql` - 业务配置
- `03_customer_supplier.sql` - 客户供应商
- `04_products_projects.sql` - 产品项目
- `05_orders_rfq.sql` - 订单和RFQ
- `06_ai_system.sql` - AI系统

## 💡 最佳实践

1. **定期备份**: 建议每周导出一次完整架构
2. **版本控制**: 将导出的 SQL 文件纳入 Git 版本管理
3. **文档同步**: 架构变更时同步更新文档
4. **测试验证**: 在测试环境验证导出的 SQL 可以正确执行

## 🚀 快速开始

```bash
# 1. 导出完整架构
node scripts/export-complete-schema.js

# 2. 查看生成的文件
cat supabase/complete_schema.sql

# 3. 在新数据库中执行（通过 Supabase Dashboard）
# 复制内容到 SQL Editor 执行
```

## 📞 需要帮助？

如果需要其他格式或定制化导出，请联系开发团队。
