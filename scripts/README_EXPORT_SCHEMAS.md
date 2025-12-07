# 数据库表结构导出工具

## 📋 目的

从现有数据库中提取所有表的完整建表语句，每个表生成一个独立的 SQL 文件，方便：
- 快速查看表结构
- 理解数据模型
- 代码审查和文档编写
- 不用翻阅几十个迁移文件

## 🚀 使用方法

### 方法一：使用 PowerShell 脚本（推荐）

```powershell
# 1. 确保 Supabase 正在运行
supabase start

# 2. 运行导出脚本（纯SQL版本，避免版本冲突）
.\scripts\export-schemas-v2.ps1

# 或使用 pg_dump 版本（需要PostgreSQL 17+）
.\scripts\export-schemas.ps1
```

**输出结果**：
```
docs/database/schemas/
├── 00_ALL_TABLES.sql          # 所有表的汇总文件
├── customers.sql               # 客户表
├── suppliers.sql               # 供应商表
├── products.sql                # 产品表
├── rfqs.sql                    # RFQ表
├── quotations.sql              # 报价单表
├── orders.sql                  # 订单表
├── invoices.sql                # 发票表
└── ... (更多表)
```

### 方法二：手动导出单个表

```powershell
# 设置密码
$env:PGPASSWORD = "postgres"

# 导出指定表
pg_dump -h localhost -p 54322 -U postgres -d postgres `
  --schema-only `
  --table=public.orders `
  --no-owner `
  --no-privileges `
  > docs/database/schemas/orders.sql
```

### 方法三：使用 Supabase Studio

1. 打开 Supabase Studio: http://localhost:54323
2. 进入 SQL Editor
3. 运行以下查询查看表结构：

```sql
-- 查看所有表名
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- 查看指定表的列信息
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'orders'
ORDER BY ordinal_position;

-- 查看表的索引
SELECT 
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'orders';

-- 查看表的约束
SELECT 
  conname AS constraint_name,
  contype AS constraint_type,
  pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid = 'orders'::regclass;
```

## 📁 输出文件格式

每个表的 SQL 文件包含：

```sql
-- =====================================================
-- 表: orders
-- 生成时间: 2024-12-07 21:45:00
-- =====================================================

CREATE TABLE orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_number character varying(50) NOT NULL,
    customer_id uuid NOT NULL,
    project_id uuid NOT NULL,
    quotation_id uuid,
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    order_date date NOT NULL,
    expected_delivery_date date,
    total_amount numeric(15,2),
    currency character varying(10) DEFAULT 'CNY'::character varying,
    incoterm character varying(20),
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT orders_pkey PRIMARY KEY (id),
    CONSTRAINT orders_order_number_key UNIQUE (order_number),
    CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id),
    CONSTRAINT orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id),
    CONSTRAINT orders_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations(id)
);

CREATE INDEX idx_orders_customer ON orders USING btree (customer_id);
CREATE INDEX idx_orders_project ON orders USING btree (project_id);
CREATE INDEX idx_orders_status ON orders USING btree (status);
```

## 🔧 配置说明

默认连接参数（在 `export-schemas-v2.ps1` 中）：
```powershell
$dbHost = "localhost"
$dbPort = "54422"        # Supabase 本地数据库端口
$dbName = "postgres"
$dbUser = "postgres"
$dbPassword = "postgres"
```

如果你的配置不同，请修改脚本中的这些变量。

## 📊 包含的内容

导出的 SQL 文件包含：
- ✅ 表定义（字段、类型、约束）
- ✅ 主键约束
- ✅ 唯一约束
- ✅ 外键约束
- ✅ 索引定义
- ✅ 默认值
- ✅ NOT NULL 约束

不包含：
- ❌ 数据内容
- ❌ 权限设置（RLS策略）
- ❌ 触发器
- ❌ 函数定义

## 🔄 更新频率

建议：
- 每次重大数据库迁移后运行一次
- 添加新表后运行一次
- 定期（如每月）运行一次保持同步

## 💡 最佳实践

1. **查看表结构时**：
   - 直接打开 `docs/database/schemas/表名.sql`
   - 比查看迁移文件更清晰

2. **理解数据模型时**：
   - 查看 `00_ALL_TABLES.sql` 获得全局视图
   - 按需查看单个表文件

3. **代码审查时**：
   - 将这些文件加入 Git（可选）
   - 方便对比表结构变更

4. **文档编写时**：
   - 直接引用这些 SQL 文件
   - 生成 ERD 图表的参考

## ⚠️ 注意事项

1. 这些文件是**只读参考**，不要用于直接执行建表
2. 真正的数据库变更仍需通过 `supabase/migrations/` 迁移文件
3. 导出的文件不会自动更新，需要手动运行脚本
4. 如果表结构很复杂，生成的 SQL 可能需要手动格式化

## 🛠️ 故障排查

**问题1**: `pg_dump: command not found`
```powershell
# 解决：确保 PostgreSQL 工具已安装并在 PATH 中
# Supabase CLI 自带 pg_dump，检查路径
where.exe pg_dump
```

**问题2**: 连接被拒绝
```powershell
# 解决：确保 Supabase 正在运行
supabase status
supabase start
```

**问题3**: 权限错误
```powershell
# 解决：检查数据库密码是否正确
$env:PGPASSWORD = "你的密码"
```

## 📚 相关资源

- [PostgreSQL pg_dump 文档](https://www.postgresql.org/docs/current/app-pgdump.html)
- [Supabase CLI 文档](https://supabase.com/docs/guides/cli)
- [项目迁移文件](../supabase/migrations/)
