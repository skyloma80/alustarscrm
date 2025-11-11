# 修复配置表 RLS 策略问题

## 问题描述

错误信息：`"new row violates row-level security policy for table \"ports\""`

这是因为配置表启用了 Row Level Security (RLS)，但没有配置允许插入数据的策略。

## 解决方案

已创建迁移文件：`supabase/migrations/003_add_config_tables_rls.sql`

### 方法 1: 通过 Supabase CLI 运行迁移（推荐）

```bash
# 确保已安装 Supabase CLI
npx supabase migration up

# 或者如果已全局安装
supabase migration up
```

### 方法 2: 通过 Supabase Dashboard 手动执行

1. 登录 [Supabase Dashboard](https://app.supabase.com)
2. 选择你的项目
3. 进入 **SQL Editor**
4. 复制 `supabase/migrations/003_add_config_tables_rls.sql` 的内容
5. 粘贴到 SQL Editor
6. 点击 **Run** 执行

### 方法 3: 临时禁用 RLS（不推荐，仅用于开发测试）

如果你只是在本地开发测试，可以临时禁用 RLS：

```sql
-- 在 Supabase SQL Editor 中执行
ALTER TABLE public.ports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.incoterms DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_methods DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_terms DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.packing_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.container_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.units_of_measurement DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_lines DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.customs_documents DISABLE ROW LEVEL SECURITY;
```

**警告**: 禁用 RLS 会使数据库不安全，仅用于本地开发！

## 迁移内容说明

迁移文件做了以下操作：

1. **启用 RLS**：为所有配置表启用行级安全
2. **创建策略**：允许所有认证用户（authenticated）管理配置数据
3. **用户设置**：用户只能管理自己的设置
4. **系统设置**：所有认证用户可以管理（后续可细化权限）

## 策略详情

### 配置表策略（12个表）
```sql
CREATE POLICY "Authenticated users can manage [table_name]" 
    ON public.[table_name] FOR ALL 
    USING (auth.role() = 'authenticated');
```

这个策略允许所有登录用户：
- ✅ SELECT（查询）
- ✅ INSERT（插入）
- ✅ UPDATE（更新）
- ✅ DELETE（删除）

### 用户设置策略
```sql
-- 用户只能查看、插入、更新自己的设置
USING (auth.uid() = user_id)
```

## 验证迁移是否成功

执行以下 SQL 查询来验证策略是否创建成功：

```sql
-- 查看 ports 表的策略
SELECT * FROM pg_policies WHERE tablename = 'ports';

-- 查看所有配置表的策略
SELECT tablename, policyname, permissive, roles, cmd 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN (
  'ports', 'incoterms', 'shipping_methods', 'payment_terms',
  'packing_types', 'container_types', 'certifications', 'trade_types',
  'units_of_measurement', 'insurance_types', 'shipping_lines', 'customs_documents'
)
ORDER BY tablename;
```

## 测试

迁移成功后，尝试在配置管理页面创建新配置项：

1. 访问 `/settings`
2. 选择任意配置表（如 Ports）
3. 点击 "Add New"
4. 填写表单
5. 点击 "Create"

应该能够成功创建，不再出现 RLS 错误。

## 后续优化建议

当前策略允许所有认证用户管理配置数据，适合小型团队。如果需要更细粒度的权限控制：

1. **创建角色表**：区分管理员和普通用户
2. **修改策略**：只允许管理员修改配置
3. **审计日志**：记录配置修改历史

示例（仅管理员可修改）：
```sql
-- 假设有 user_roles 表
CREATE POLICY "Only admins can modify ports" 
    ON public.ports FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_roles 
            WHERE user_id = auth.uid() 
            AND role = 'admin'
        )
    );
```

## 相关文档

- [Supabase RLS 文档](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL RLS 文档](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
