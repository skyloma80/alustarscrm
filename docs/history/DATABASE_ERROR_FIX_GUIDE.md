# 🔧 "Database error querying schema" 修复指南

## ❌ 错误症状
- 浏览器显示："Database error querying schema"
- API 请求失败
- 页面无法加载数据

---

## 🎯 快速修复（按顺序尝试）

### 修复1：重启所有服务 ⭐ 最常见

```bash
# 1. 停止所有Node进程
taskkill /F /IM node.exe

# 2. 重启Supabase
supabase stop
supabase start

# 3. 重启开发服务器
npm run dev
```

**刷新浏览器**（Ctrl + Shift + R）

---

### 修复2：验证数据库表 ⭐⭐

在 Supabase Studio (`http://localhost:54323`) SQL Editor 执行：

```sql
-- 检查表是否存在
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'purchase_orders',
    'purchase_order_payments',
    'purchase_order_items'
  );

-- 应该返回3行

-- 检查新字段
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'purchase_orders' 
  AND column_name IN ('paid_amount', 'payment_terms', 'payment_due_date');

-- 应该返回3行
```

**如果表或字段不存在**：
```bash
# 重新执行迁移
supabase db reset
```

---

### 修复3：检查 RLS 策略

```sql
-- 查看 RLS 策略
SELECT 
  tablename,
  policyname,
  permissive,
  cmd
FROM pg_policies 
WHERE tablename = 'purchase_order_payments';

-- 应该看到4条策略：SELECT, INSERT, UPDATE, DELETE
```

**如果策略缺失**，在 SQL Editor 执行：

```sql
-- 启用 RLS
ALTER TABLE purchase_order_payments ENABLE ROW LEVEL SECURITY;

-- 创建策略
CREATE POLICY "允许认证用户查看采购付款记录" ON purchase_order_payments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户创建采购付款记录" ON purchase_order_payments
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户更新采购付款记录" ON purchase_order_payments
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户删除采购付款记录" ON purchase_order_payments
  FOR DELETE USING (auth.role() = 'authenticated');
```

---

### 修复4：检查环境变量

检查 `.env.local` 文件：

```bash
# 应该包含
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhb...（长字符串）
```

**如果缺失**：
```bash
# 重新生成
supabase status
# 复制 API URL 和 anon key 到 .env.local
```

---

### 修复5：清除 Next.js 缓存

```bash
# 删除缓存
rm -rf .next
rm -rf node_modules/.cache

# 重新构建
npm run dev
```

---

## 🔍 详细诊断

### 诊断1：查看浏览器控制台

1. 按 **F12** 打开开发者工具
2. 切换到 **Console** 标签
3. 查找红色错误信息

**常见错误**：

#### 错误A：`fetch failed` 或 `Failed to fetch`
**原因**：开发服务器未运行或端口冲突
```bash
# 解决
npm run dev
```

#### 错误B：`relation "purchase_order_payments" does not exist`
**原因**：迁移未执行
```bash
# 解决
supabase db reset
```

#### 错误C：`row-level security policy violation`
**原因**：RLS策略过严或未认证
```bash
# 解决：检查是否已登录
# 或在 SQL Editor 添加策略（见修复3）
```

#### 错误D：`column "xxx" does not exist`
**原因**：字段未添加
```bash
# 解决：重新执行迁移
supabase migration up
```

---

### 诊断2：查看 Network 标签

1. 开发者工具 → **Network** 标签
2. 刷新页面
3. 查找红色的失败请求

**点击失败的请求**：
- **Preview** 标签：查看错误详情
- **Response** 标签：查看完整错误信息

---

### 诊断3：检查 API 路由日志

**终端中查看**：
```
GET /api/purchase-orders/xxx/payments 500 (Internal Server Error)
```

**如果看到 500 错误**：
- 查看终端的详细错误堆栈
- 检查 API 文件的代码

---

## 🐛 特定错误修复

### 错误：purchase_order_payments 不存在

```bash
# 验证迁移已执行
SELECT version FROM supabase_migrations.schema_migrations 
WHERE version = 60;

# 如果没有结果，手动执行迁移
supabase migration up
```

---

### 错误：TypeScript 类型错误

```bash
# 重新生成 Supabase 类型
supabase gen types typescript --local > lib/database.types.ts

# 重启 TypeScript 服务器
# VS Code: Ctrl+Shift+P → TypeScript: Restart TS Server
```

---

### 错误：API 路由返回 404

**检查文件是否存在**：
```
✅ app/api/purchase-orders/[id]/payments/route.ts
✅ app/api/purchase-orders/[id]/payments/[paymentId]/route.ts
✅ app/api/purchase-orders/[id]/payments/[paymentId]/verify/route.ts
```

**如果缺失**：重新创建这些文件（参考 PURCHASE_ORDER_PAYMENT_IMPLEMENTATION_COMPLETE.md）

---

## 📋 完整诊断清单

运行以下脚本进行全面诊断：

### 步骤1：数据库诊断

在 Supabase Studio SQL Editor 执行 `diagnose_database.sql`

### 步骤2：服务状态检查

```bash
# Supabase 服务
supabase status

# 应该看到：
# ✅ API URL: http://127.0.0.1:54321
# ✅ DB URL: postgresql://...
# ✅ Studio URL: http://127.0.0.1:54323
```

### 步骤3：文件完整性检查

```bash
# 检查关键文件
ls app/api/purchase-orders/[id]/payments/route.ts
ls components/purchase-orders/payment-manager-tab.tsx
ls components/purchase-orders/payment-form-dialog.tsx
```

---

## 🆘 仍然无法解决？

### 提供以下信息：

1. **错误截图**
   - 浏览器控制台（F12 → Console）
   - Network标签的失败请求
   - 终端的错误日志

2. **环境信息**
   ```bash
   node -v
   npm -v
   supabase --version
   ```

3. **执行以下命令并提供输出**
   ```bash
   supabase status
   npm run build 2>&1 | Select-String "error"
   ```

4. **诊断SQL结果**
   - 执行 `diagnose_database.sql` 的完整输出

---

## ✅ 验证修复成功

修复后，按以下步骤验证：

### 1. 数据库查询正常
```sql
SELECT COUNT(*) FROM purchase_order_payments;
-- 应该返回数字（即使是0）
```

### 2. 页面加载正常
1. 访问采购订单详情页
2. 滚动到底部查看"付款管理"部分
3. 不应该看到任何错误

### 3. API 正常
打开浏览器控制台 → Network 标签
- 所有请求应该返回 200 或 304
- 没有红色的失败请求

### 4. 功能正常
1. 点击"记录付款"按钮
2. 填写表单
3. 提交成功

---

**修复完成！** 🎉
