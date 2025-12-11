# 修复采购订单保存错误

## 问题描述
保存采购订单时出现错误：`Error: 保存失败: {}`

## 根本原因
`purchase_orders` 表缺少 `terms_and_conditions` 字段，但代码尝试插入该字段的值。

## 解决方案

### 方案 1: 使用 PowerShell 脚本（推荐）

1. 打开 PowerShell
2. 运行以下命令：

```powershell
cd D:\AlustarsCRM\scripts
.\apply-migration-80.ps1
```

3. 按提示输入 Supabase 数据库密码
4. 等待执行完成

### 方案 2: 使用 Supabase 仪表板

1. 登录 [Supabase 仪表板](https://supabase.com/dashboard)
2. 选择你的项目
3. 点击左侧菜单的 "SQL Editor"
4. 创建新查询
5. 复制以下 SQL：

```sql
-- 为 purchase_orders 表添加 terms_and_conditions 字段

ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS terms_and_conditions TEXT;

-- 添加注释
COMMENT ON COLUMN purchase_orders.terms_and_conditions IS '采购订单的条款和条件';
```

6. 点击 "Run" 执行 SQL

### 方案 3: 使用 psql 命令行

如果你已安装 PostgreSQL 客户端工具：

```bash
# 连接到数据库
psql "postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres"

# 执行 SQL
\i D:/AlustarsCRM/supabase/migrations/80_add_terms_to_purchase_orders.sql
```

## 验证修复

应用 migration 后，尝试创建新的采购订单：

1. 访问 `/purchase-orders/new`
2. 填写必填信息
3. 点击"保存为草稿"或"保存并发送"
4. 应该能够成功保存，不再出现错误

## 技术细节

### 修改的文件

1. **新增 Migration 文件**
   - `supabase/migrations/80_add_terms_to_purchase_orders.sql`
   - 添加 `terms_and_conditions` 字段到 `purchase_orders` 表

2. **改进错误处理**
   - `app/purchase-orders/new/page.tsx`
   - 改进了 `handleSaveDraft` 和 `handleSaveAndSend` 函数的错误处理
   - 现在会显示更详细的 Supabase 错误信息

3. **工具脚本**
   - `scripts/apply-migration-80.ps1` - PowerShell 脚本
   - `scripts/apply-migration-80.js` - Node.js 脚本（备用）

### 数据库变更

```sql
ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS terms_and_conditions TEXT;
```

这将在 `purchase_orders` 表中添加一个新的可选字段 `terms_and_conditions`，用于存储采购订单的条款和条件。

## 相关文件

- Migration 文件: `supabase/migrations/80_add_terms_to_purchase_orders.sql`
- 修复脚本: `scripts/apply-migration-80.ps1`
- 页面代码: `app/purchase-orders/new/page.tsx`

## 后续步骤

修复完成后，建议：

1. 测试创建采购订单功能
2. 验证条款和条件字段是否正常保存
3. 检查其他可能使用该字段的页面

## 参考

- [Supabase 数据库迁移文档](https://supabase.com/docs/guides/database/migrations)
- [PostgreSQL ALTER TABLE 文档](https://www.postgresql.org/docs/current/sql-altertable.html)
