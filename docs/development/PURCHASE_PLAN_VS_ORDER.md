# 采购计划 vs 采购订单

> **创建时间**: 2024-11-19  
> **重要性**: 🔴 核心业务概念区分

---

## 🎯 核心区别

### 采购计划 (Purchase Plan)

**定义**: 基于RFQ比价结果，制定的采购意向和成本预估

**时机**: 在对客户报价**之前**

**目的**: 
- 确定产品成本
- 为客户报价提供依据
- 规划性质，未正式下单

**特点**:
- ✅ 可以修改
- ✅ 可以取消
- ❌ 未向供应商承诺
- ❌ 不具备法律效力

**数据存储**:
```
rfq_product_selections (产品级别的供应商选择)
    ↓
products_projects (预估成本)
```

---

### 采购订单 (Purchase Order, PO)

**定义**: 正式向供应商下达的采购指令

**时机**: 在客户**接受报价之后**

**目的**:
- 正式向供应商采购
- 具有法律约束力
- 确保供应商备货

**特点**:
- ✅ 具备法律效力
- ✅ 向供应商承诺
- ⚠️ 修改需供应商同意
- ❌ 轻易不可取消

**数据存储**:
```
purchase_orders (采购订单主表)
purchase_order_items (订单明细)
```

---

## 📋 完整业务流程

```
1. RFQ询价 → 多家供应商报价
              ↓
2. AI比价分析 → 推荐混合采购方案
              ↓
3. 选择供应商 → 保存到 rfq_product_selections
              ↓
4. 生成采购计划 ✅ (用于成本预估)
   - 数据来源: rfq_product_selections
   - 目的: 确定对客户的报价成本
   - 状态: 计划/草稿
              ↓
5. 对客户报价 (基于采购计划的成本)
              ↓
6. 客户评估
              ↓
7. 客户接受报价
              ↓
8. 创建销售订单 (Sales Order)
              ↓
9. 生成采购订单 ✅ (正式向供应商下单)
   - 数据来源: 采购计划 + 销售订单
   - 目的: 正式采购
   - 状态: Pending → Confirmed
              ↓
10. 供应商确认 → 生产/发货
```

---

## 🔑 关键时间点

### 采购计划时间点
```
RFQ比价完成 ← [这里生成采购计划]
    ↓
对客户报价
```

### 采购订单时间点
```
客户接受报价 ← [这里生成采购订单]
    ↓
向供应商下单
```

---

## 📊 数据结构对比

### 采购计划数据

```typescript
// rfq_product_selections
{
  rfq_id: "RFQ-2024-001",
  product_id: "prod_A",
  selected_supplier_id: "supplier_A",
  unit_price: 480,
  selection_reason: "best_price",
  status: "planned"  // 计划状态
}

// products_projects (同步后)
{
  product_id: "prod_A",
  estimated_cost: 480,  // 预估成本
  cost_source: "rfq_quotation",
  selected_supplier_id: "supplier_A"
}
```

### 采购订单数据

```typescript
// purchase_orders (客户接受报价后创建)
{
  id: "PO-2024-001",
  po_number: "PO-2024-001",
  supplier_id: "supplier_A",
  project_id: "proj_001",
  rfq_id: "RFQ-2024-001",
  status: "Confirmed",  // 正式状态
  total_amount: 48000
}

// purchase_order_items
{
  purchase_order_id: "PO-2024-001",
  product_id: "prod_A",
  quantity: 100,
  unit_price: 480,  // 确认的采购价
  total_price: 48000
}
```

---

## 💡 实际应用场景

### 场景1: 客户接受报价

```
1. 采购计划已存在
   产品A: $480 (供应商A)
   产品B: $780 (供应商B)

2. 客户报价: 
   产品A: $638 (利润率25%)
   产品B: $1,023 (利润率25%)

3. 客户接受 ✅

4. 生成采购订单:
   - PO-001 → 供应商A (产品A × 100台)
   - PO-002 → 供应商B (产品B × 50台)

5. 向供应商下单确认
```

### 场景2: 客户拒绝报价

```
1. 采购计划已存在
   产品A: $480 (供应商A)

2. 客户报价: $638

3. 客户拒绝 ❌ (价格太高)

4. 重新调整报价或取消
   
5. 采购计划仍然保留（可用于下次报价）
   
6. 不生成采购订单 ← 没有向供应商承诺
```

---

## 🔧 API命名规范

### 采购计划相关API

```typescript
// 生成采购计划（RFQ比价后）
POST /api/rfqs/[id]/generate-purchase-plan

// 获取采购计划
GET /api/rfqs/[id]/purchase-plan

// 更新采购计划
PATCH /api/rfqs/[id]/purchase-plan
```

### 采购订单相关API

```typescript
// 生成采购订单（客户接受报价后）
POST /api/rfqs/[id]/generate-purchase-orders

// 获取采购订单
GET /api/purchase-orders/[id]

// 确认采购订单
PATCH /api/purchase-orders/[id]/confirm
```

---

## ⚠️ 常见误解

### ❌ 错误理解

1. "RFQ比价后就生成采购订单"
2. "采购计划就是采购订单"
3. "报价前需要先向供应商下单"

### ✅ 正确理解

1. RFQ比价后生成**采购计划**，用于成本预估
2. 采购计划是预估，采购订单是正式承诺
3. 报价前只有计划，客户接受后才下单

---

## 📝 数据库表设计建议

### 建议：明确区分两个概念

```sql
-- 采购计划表（可选，目前存在rfq_product_selections中）
CREATE TABLE purchase_plans (
  id TEXT PRIMARY KEY,
  rfq_id TEXT,
  project_id TEXT,
  status TEXT DEFAULT 'planned',  -- planned, used, cancelled
  created_at TIMESTAMPTZ
);

CREATE TABLE purchase_plan_items (
  id TEXT PRIMARY KEY,
  plan_id TEXT,
  product_id TEXT,
  selected_supplier_id TEXT,
  estimated_unit_price DECIMAL(15,2),
  quantity INTEGER
);

-- 采购订单表（已存在）
CREATE TABLE purchase_orders (
  id TEXT PRIMARY KEY,
  po_number TEXT UNIQUE,
  supplier_id TEXT,
  project_id TEXT,
  rfq_id TEXT,
  purchase_plan_id TEXT,  -- 关联采购计划
  status TEXT,  -- Pending, Confirmed, Shipped, Received
  created_at TIMESTAMPTZ
);
```

---

## 🎯 总结

| 维度 | 采购计划 | 采购订单 |
|------|---------|---------|
| **时机** | 客户报价前 | 客户接受后 |
| **目的** | 成本预估 | 正式采购 |
| **性质** | 规划 | 承诺 |
| **法律效力** | 无 | 有 |
| **可修改性** | 高 | 低 |
| **对象** | 内部使用 | 向供应商 |
| **数据表** | rfq_product_selections | purchase_orders |

**核心原则**: 
- 采购计划 = 我们**打算**买什么
- 采购订单 = 我们**承诺**买什么

---

**文档版本**: v1.0  
**创建时间**: 2024-11-19  
**重要性**: 核心业务概念区分
