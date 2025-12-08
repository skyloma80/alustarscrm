# 💰 采购订单付款管理方案

## 🎯 业务需求

**问题**：采购订单详情页缺少付款记录功能

**业务逻辑对比**：

| 类型 | 说明 | 当前状态 |
|------|------|---------|
| **销售订单** | 记录客户付款（收款） | ✅ 已实现 |
| **采购订单** | 记录供应商付款（付款） | ❌ **缺失** |

---

## 📊 现状分析

### 销售订单的收款管理
**表**: `order_payments`
- 收款类型：定金、进度款、尾款、全款
- 审核状态：待核实、已核实、已拒绝
- 自动更新订单的已收款金额

### 采购订单的付款管理
**状态**: ❌ 不存在

**影响**：
- 无法记录向供应商的付款
- 无法追踪付款进度
- 财务数据不完整
- 无法进行成本核算

---

## 💡 解决方案

### 方案A：共用 order_payments 表（不推荐）

**优点**：
- 无需新建表
- 逻辑简单

**缺点**：
- ❌ 语义混淆（收款 vs 付款）
- ❌ 字段名不准确（order_id vs purchase_order_id）
- ❌ 业务逻辑耦合

### 方案B：创建 purchase_order_payments 表（推荐）✅

**优点**：
- ✅ 语义清晰（付款给供应商）
- ✅ 字段准确（purchase_order_id）
- ✅ 业务独立
- ✅ 便于扩展

**缺点**：
- 需要新建表

---

## 🗄️ 数据库设计

### 创建 purchase_order_payments 表

```sql
-- 采购订单付款记录表
CREATE TABLE IF NOT EXISTS purchase_order_payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  
  -- 付款信息
  payment_type TEXT NOT NULL CHECK (payment_type IN ('deposit', 'progress', 'final', 'full')),
  amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'CNY',
  payment_date DATE NOT NULL,
  payment_method TEXT, -- 付款方式：bank_transfer, cash, check, credit_card
  
  -- 银行信息
  bank_name TEXT,
  account_number TEXT,
  transaction_reference TEXT, -- 交易参考号/流水号
  
  -- 凭证
  receipt_file_path TEXT, -- 付款凭证路径
  
  -- 审核
  verification_status TEXT NOT NULL DEFAULT 'pending' 
    CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  
  -- 备注
  notes TEXT,
  
  -- 时间戳
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 注释
COMMENT ON TABLE purchase_order_payments IS '采购订单付款记录';
COMMENT ON COLUMN purchase_order_payments.payment_type IS '付款类型：deposit=定金, progress=进度款, final=尾款, full=全款';
COMMENT ON COLUMN purchase_order_payments.verification_status IS '核实状态：pending=待核实, verified=已核实, rejected=已拒绝';

-- 索引
CREATE INDEX idx_po_payments_po_id ON purchase_order_payments(purchase_order_id);
CREATE INDEX idx_po_payments_payment_date ON purchase_order_payments(payment_date);
CREATE INDEX idx_po_payments_verification_status ON purchase_order_payments(verification_status);

-- 触发器：自动更新 updated_at
CREATE TRIGGER update_po_payments_updated_at
  BEFORE UPDATE ON purchase_order_payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 触发器：自动更新采购订单的已付款金额
CREATE OR REPLACE FUNCTION update_purchase_order_paid_amount()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE purchase_orders
  SET paid_amount = (
    SELECT COALESCE(SUM(amount), 0)
    FROM purchase_order_payments
    WHERE purchase_order_id = COALESCE(NEW.purchase_order_id, OLD.purchase_order_id)
      AND verification_status = 'verified'
  )
  WHERE id = COALESCE(NEW.purchase_order_id, OLD.purchase_order_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_po_paid_amount_on_payment
  AFTER INSERT OR UPDATE OR DELETE ON purchase_order_payments
  FOR EACH ROW EXECUTE FUNCTION update_purchase_order_paid_amount();

-- RLS 策略
ALTER TABLE purchase_order_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "允许认证用户查看采购付款记录" ON purchase_order_payments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户创建采购付款记录" ON purchase_order_payments
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户更新采购付款记录" ON purchase_order_payments
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "允许认证用户删除采购付款记录" ON purchase_order_payments
  FOR DELETE USING (auth.role() = 'authenticated');
```

### 扩展 purchase_orders 表

```sql
-- 添加付款相关字段
ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(15, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS payment_terms TEXT, -- 付款条款
ADD COLUMN IF NOT EXISTS payment_due_date DATE; -- 付款截止日期

COMMENT ON COLUMN purchase_orders.paid_amount IS '已付款金额（由触发器自动更新）';
COMMENT ON COLUMN purchase_orders.payment_terms IS '付款条款：如30%定金，70%尾款';
COMMENT ON COLUMN purchase_orders.payment_due_date IS '付款截止日期';
```

---

## 🎨 UI 设计

### 采购订单详情页 - 添加付款管理 Tab

```
┌─ 采购订单详情页 ─────────────────────────────┐
│                                              │
│ [基本信息] [产品明细] [付款管理] [文档管理]  │
│                      ^^^^^^^^                │
│                      新增 Tab                 │
└──────────────────────────────────────────────┘
```

### 付款管理 Tab 内容

```
┌─ 付款概览 ──────────────────────────────┐
│ 订单总额：¥25,720.00                    │
│ 已付款：  ¥7,716.00  (30%)              │
│ 待付款：  ¥18,004.00 (70%)              │
│                                          │
│ 付款进度：[████████░░░░░░░░] 30%        │
└──────────────────────────────────────────┘

┌─ 付款记录 ──────────────────────────────┐
│ [+ 记录付款]                             │
│                                          │
│ 日期       类型    金额      状态   操作 │
│ 2025-12-07 定金   ¥7,716   已核实  📄🗑️ │
│ -          进度款  -        -       -   │
│ -          尾款    -        -       -   │
└──────────────────────────────────────────┘
```

### 记录付款对话框

```
┌─ 记录付款 ──────────────────────┐
│                                  │
│ 付款类型：[定金 ▼]              │
│ 付款金额：¥ [7,716.00]          │
│ 付款日期：[2025-12-07]          │
│ 付款方式：[银行转账 ▼]          │
│                                  │
│ 银行名称：[中国工商银行]        │
│ 交易流水：[20251207001]         │
│                                  │
│ 付款凭证：[📎 上传文件]         │
│                                  │
│ 备注：     [_______________]     │
│                                  │
│ [取消]  [保存]                   │
└──────────────────────────────────┘
```

---

## 📝 功能清单

### 1. 付款记录管理

#### 1.1 记录付款
- [ ] 选择付款类型（定金、进度款、尾款、全款）
- [ ] 输入付款金额
- [ ] 选择付款日期
- [ ] 选择付款方式
- [ ] 填写银行信息
- [ ] 上传付款凭证
- [ ] 添加备注

#### 1.2 查看付款记录
- [ ] 列表显示所有付款记录
- [ ] 显示付款概览（总额、已付、待付）
- [ ] 显示付款进度条
- [ ] 按状态筛选（待核实、已核实、已拒绝）

#### 1.3 审核付款
- [ ] 财务人员核实付款
- [ ] 标记为已核实/已拒绝
- [ ] 自动更新已付款金额

#### 1.4 管理付款凭证
- [ ] 查看付款凭证
- [ ] 下载付款凭证
- [ ] 删除付款记录（仅待核实状态）

### 2. 付款提醒

#### 2.1 逾期提醒
- [ ] 检查付款截止日期
- [ ] 显示逾期警告
- [ ] 邮件提醒

#### 2.2 付款进度提醒
- [ ] 定金未付提醒
- [ ] 尾款到期提醒

---

## 🔧 实施步骤

### Phase 1: 数据库（1小时）
1. **创建迁移文件**
   - [ ] `55_create_purchase_order_payments.sql`
   - [ ] 创建 `purchase_order_payments` 表
   - [ ] 扩展 `purchase_orders` 表
   - [ ] 创建触发器和索引
   - [ ] 创建 RLS 策略

2. **执行迁移**
   ```bash
   # 在 Supabase Studio 执行
   ```

### Phase 2: API（2小时）
3. **创建付款记录 API**
   - [ ] `POST /api/purchase-orders/[id]/payments` - 创建付款记录
   - [ ] `GET /api/purchase-orders/[id]/payments` - 获取付款列表
   - [ ] `PUT /api/purchase-orders/[id]/payments/[paymentId]` - 更新付款
   - [ ] `DELETE /api/purchase-orders/[id]/payments/[paymentId]` - 删除付款
   - [ ] `POST /api/purchase-orders/[id]/payments/[paymentId]/verify` - 审核付款

4. **付款凭证上传 API**
   - [ ] `POST /api/purchase-orders/[id]/payments/[paymentId]/upload-receipt`

### Phase 3: UI组件（3小时）
5. **创建付款管理组件**
   - [ ] `components/purchase-orders/payment-manager-tab.tsx`
   - [ ] `components/purchase-orders/payment-form-dialog.tsx`
   - [ ] `components/purchase-orders/payment-list.tsx`

6. **集成到详情页**
   - [ ] 在采购订单详情页添加"付款管理" Tab
   - [ ] 显示付款概览
   - [ ] 显示付款记录列表

### Phase 4: 测试（1小时）
7. **功能测试**
   - [ ] 记录付款
   - [ ] 上传凭证
   - [ ] 审核付款
   - [ ] 验证金额自动更新
   - [ ] 测试删除功能

---

## 📊 数据流设计

```
用户操作：记录付款
    ↓
填写付款信息（金额、日期、方式等）
    ↓
上传付款凭证（可选）
    ↓
POST /api/purchase-orders/{id}/payments
    ↓
插入 purchase_order_payments 表
    ↓
触发器自动更新 purchase_orders.paid_amount
    ↓
返回付款记录
    ↓
刷新付款列表和概览
```

---

## 🎯 业务价值

### 1. 财务管理
- ✅ 完整的采购付款记录
- ✅ 准确的成本核算
- ✅ 付款进度追踪

### 2. 供应商关系
- ✅ 按时付款记录
- ✅ 付款透明度
- ✅ 信用管理

### 3. 现金流管理
- ✅ 应付账款明细
- ✅ 付款计划管理
- ✅ 资金需求预测

### 4. 审计合规
- ✅ 完整的付款凭证
- ✅ 审批流程记录
- ✅ 审计追溯

---

## 💰 成本估算

| 阶段 | 工作量 | 说明 |
|------|--------|------|
| Phase 1: 数据库 | 1小时 | 创建表和触发器 |
| Phase 2: API | 2小时 | 5个API接口 |
| Phase 3: UI | 3小时 | 付款管理组件 |
| Phase 4: 测试 | 1小时 | 功能测试 |
| **总计** | **7小时** | 完整实现 |

---

## 🚀 快速开始

### 最小可行版本（MVP）
如果时间紧张，可以先实现核心功能：

1. **创建付款记录** (2小时)
   - 数据库表
   - 简单的记录付款API
   - 基础的付款列表UI

2. **查看付款记录** (1小时)
   - 付款列表显示
   - 付款概览

**MVP总计：3小时**

---

## 🎉 与销售订单功能对齐

| 功能 | 销售订单 | 采购订单 | 状态 |
|------|---------|---------|------|
| 基本信息 | ✅ | ✅ | 完整 |
| 产品明细 | ✅ | ✅ | 完整 |
| **付款管理** | ✅ 收款 | ❌ → ✅ 付款 | **待实现** |
| 发货管理 | ✅ | ⏰ | 可选 |
| 文档管理 | ✅ | ⏰ | 可选 |

---

**优先级**: ⭐⭐⭐⭐ 高  
**业务价值**: 极高  
**技术难度**: 中等  
**推荐实施**: ✅ 立即开始

---

## 🤔 您的选择

1. ✅ **立即实施完整方案**（7小时）- 推荐
2. ⏰ **先实施MVP**（3小时）- 快速上线
3. 📋 **仅提供方案**，稍后实施

请告诉我您的选择！
