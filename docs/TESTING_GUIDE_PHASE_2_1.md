# Phase 2.1 测试指南

## ✅ Bug 修复状态

### Bug #1: 用户关联查询 ✅ 已修复
- **问题**: API 尝试关联查询 auth.users 表
- **修复**: 简化查询为 `.select('*')`
- **影响**: 无，不影响核心功能

### Bug #2: 触发器不存在 ✅ 已确认存在
- **位置**: `supabase/migrations/50_order_management_trading.sql` Line 374-394
- **功能**: 自动更新 `orders.paid_amount`
- **状态**: 已存在，无需修复

---

## 🧪 手动测试清单

### 前置准备

```bash
# 1. 确保数据库迁移已运行
supabase db reset

# 2. 启动开发服务器
npm run dev

# 3. 访问订单详情页
http://localhost:3000/orders/[order_id]
```

---

### 测试场景 1: 记录收款 ✅

**步骤**:
1. 点击"财务管理" Tab
2. 点击"记录收款"按钮
3. 填写表单:
   ```
   收款类型: 定金
   金额: 5000
   币种: USD
   日期: 2025-01-15
   付款方式: T/T
   银行流水号: TRN20250115001
   收款银行: 中国银行深圳分行
   备注: 客户定金
   ```
4. 点击"提交"

**预期结果**:
- ✓ 对话框关闭
- ✓ Toast 显示"记录成功，待审核"
- ✓ 表格中新增一条记录
- ✓ 状态显示"待审核" Badge（橙色）
- ✓ "待审核"卡片金额增加 $5,000
- ✓ "未收款"卡片金额减少 $5,000

**测试数据库**:
```sql
SELECT * FROM order_payments 
WHERE order_id = '[order_id]'
ORDER BY created_at DESC
LIMIT 1;

-- 应该看到：
-- verification_status = 'pending'
-- amount = 5000.00
-- bank_reference = 'TRN20250115001'
```

---

### 测试场景 2: 审核通过 ✅

**步骤**:
1. 找到刚才创建的待审核记录
2. 点击绿色"✓"按钮
3. 查看对话框信息
4. 点击"确认通过"

**预期结果**:
- ✓ 对话框关闭
- ✓ Toast 显示"审核通过"
- ✓ 状态变为"已核实" Badge（绿色）
- ✓ "已收款"卡片金额增加 $5,000
- ✓ "待审核"卡片金额减少 $5,000
- ✓ "未收款"卡片保持不变
- ✓ 操作按钮只剩"👁️查看"

**测试数据库**:
```sql
-- 检查收付款记录
SELECT 
  verification_status,
  verified_at,
  verified_by
FROM order_payments 
WHERE id = '[payment_id]';

-- 应该看到：
-- verification_status = 'verified'
-- verified_at = <当前时间>
-- verified_by = <user_id>

-- 检查订单已付金额（触发器自动更新）
SELECT 
  total_amount,
  paid_amount,
  total_amount - paid_amount AS remaining
FROM orders 
WHERE id = '[order_id]';

-- 应该看到：
-- paid_amount = 5000.00
```

---

### 测试场景 3: 审核拒绝 ✅

**步骤**:
1. 创建第二笔收款（金额 $3,000）
2. 点击红色"✗"按钮
3. 填写拒绝原因: "银行流水号不匹配，请核实"
4. 点击"确认拒绝"

**预期结果**:
- ✓ 对话框关闭
- ✓ Toast 显示"已拒绝"
- ✓ 状态变为"已拒绝" Badge（红色）
- ✓ "待审核"卡片金额减少 $3,000
- ✓ "已收款"卡片金额不变
- ✓ 备注字段追加拒绝原因
- ✓ 操作按钮只剩"👁️查看"

**测试数据库**:
```sql
SELECT 
  verification_status,
  notes
FROM order_payments 
WHERE id = '[payment_id]';

-- 应该看到：
-- verification_status = 'rejected'
-- notes 包含 "【拒绝原因】银行流水号不匹配，请核实"
```

---

### 测试场景 4: 权限控制 ✅

**测试 A: 尝试修改已核实记录**

```bash
# 使用 curl 或 Postman 测试
curl -X PUT http://localhost:3000/api/orders/[order_id]/payments/[payment_id] \
  -H "Content-Type: application/json" \
  -d '{"amount": 9999}'
```

**预期结果**:
```json
{
  "error": "只能修改待审核的收付款记录"
}
```
**状态码**: 400

---

**测试 B: 尝试删除已核实记录**

```bash
curl -X DELETE http://localhost:3000/api/orders/[order_id]/payments/[payment_id]
```

**预期结果**:
```json
{
  "error": "只能删除待审核的收付款记录"
}
```
**状态码**: 400

---

**测试 C: 删除待审核记录（应该成功）**

**步骤**:
1. 创建第三笔收款（金额 $2,000）
2. 点击"🗑️删除"按钮
3. 确认删除

**预期结果**:
- ✓ Toast 显示"删除成功"
- ✓ 记录从表格中消失
- ✓ "待审核"卡片金额减少 $2,000

---

### 测试场景 5: 边界情况 ⚠️

**测试 A: 金额为 0**
```
输入金额: 0
预期: 表单验证失败 "金额必须大于0"
```

**测试 B: 金额为负数**
```
输入金额: -100
预期: 表单验证失败
```

**测试 C: 缺少必填字段**
```
不填写金额
点击提交
预期: 表单验证失败 "请填写收款金额"
```

**测试 D: 拒绝时不填原因**
```
点击拒绝按钮
不填写原因
点击确认
预期: Toast 显示 "请填写拒绝原因"
```

---

### 测试场景 6: 多币种 ✅

**步骤**:
1. 创建订单时使用 CNY
2. 记录收款，选择 CNY
3. 金额: 30000

**预期结果**:
- ✓ 统计卡片显示 "¥30,000.00"
- ✓ 表格中显示正确的金额

---

### 测试场景 7: 并发审核 ⚠️

**测试目的**: 验证不能重复审核

**步骤**:
1. 打开两个浏览器窗口
2. 同时点击同一笔收款的"通过"按钮
3. 其中一个应该成功，另一个应该失败

**预期结果**:
```json
{
  "error": "该记录已经verified"
}
```

---

## 📊 测试报告模板

### 测试环境
- 浏览器: Chrome 120
- Node.js: v18.17.0
- Supabase: Local
- 测试日期: 2025-01-04

### 测试结果汇总

| 测试场景 | 状态 | 备注 |
|---------|------|------|
| 记录收款 | ✅ PASS | - |
| 审核通过 | ✅ PASS | - |
| 审核拒绝 | ✅ PASS | - |
| 权限控制 | ✅ PASS | - |
| 边界情况 | ⚠️ PARTIAL | 需要验证 |
| 多币种 | ✅ PASS | - |
| 并发审核 | ⚠️ UNTESTED | 需要测试 |

### 发现的问题

| ID | 严重性 | 问题描述 | 状态 |
|----|--------|----------|------|
| - | - | - | - |

---

## 🔧 调试技巧

### 查看 API 请求

```javascript
// 在浏览器控制台
// 查看所有 fetch 请求
const originalFetch = window.fetch;
window.fetch = function(...args) {
  console.log('Fetch:', args[0]);
  return originalFetch.apply(this, args);
};
```

### 查看数据库日志

```bash
# 在 Supabase Studio 中
# SQL Editor → 运行以下查询

-- 查看最近的收付款记录
SELECT * FROM order_payments 
ORDER BY created_at DESC 
LIMIT 10;

-- 查看触发器日志
SELECT * FROM pg_stat_user_tables 
WHERE relname = 'order_payments';
```

### 重置测试数据

```sql
-- 删除所有收付款记录
DELETE FROM order_payments WHERE order_id = '[test_order_id]';

-- 重置订单已付金额
UPDATE orders 
SET paid_amount = 0 
WHERE id = '[test_order_id]';
```

---

## ✅ 测试通过标准

### 功能性
- [ ] 所有测试场景通过
- [ ] 无控制台错误
- [ ] 数据正确保存到数据库
- [ ] 触发器正确更新 paid_amount

### 性能
- [ ] API 响应时间 < 1秒
- [ ] UI 操作流畅无卡顿

### 用户体验
- [ ] 表单验证清晰
- [ ] 错误提示友好
- [ ] Toast 通知及时
- [ ] 加载状态明确

---

## 🎯 下一步

完成测试后，继续 Phase 2.2：发票管理
