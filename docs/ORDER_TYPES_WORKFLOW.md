# 订单类型与灵活流程设计

## 业务背景

外贸公司有两种主要经营模式：

### 1. 🏭 生产型订单（Manufacturer）
- 自己工厂生产产品
- 需要生产计划、车间管理、质检
- 流程复杂，周期长

### 2. 🛒 贸易型订单（Trading）
- 从供应商采购现成产品
- 直接转售给客户
- 流程简化，周期短

**挑战**：如何在一个系统中灵活支持这两种模式？

---

## ✅ 解决方案：订单类型配置

### 核心设计思想

**订单类型决定流程和文档要求**

```
订单创建时选择类型
    ↓
系统加载对应的：
- 状态流程
- 文档要求
- 阶段任务
```

---

## 📋 数据库设计

### 1. 扩展 orders 表

```sql
ALTER TABLE orders ADD COLUMN order_type TEXT DEFAULT 'manufacturing';
ALTER TABLE orders ADD COLUMN business_model TEXT DEFAULT 'production';

-- 订单类型约束
ALTER TABLE orders ADD CONSTRAINT orders_order_type_check 
  CHECK (order_type IN ('manufacturing', 'trading', 'hybrid', 'sample'));

-- 业务模式约束  
ALTER TABLE orders ADD CONSTRAINT orders_business_model_check
  CHECK (business_model IN ('production', 'procurement', 'mixed'));

-- 创建索引
CREATE INDEX idx_orders_order_type ON orders(order_type);
CREATE INDEX idx_orders_business_model ON orders(business_model);
```

**字段说明**：

| 字段 | 说明 | 可选值 |
|------|------|--------|
| `order_type` | 订单类型 | manufacturing（标准生产）<br>trading（纯贸易）<br>hybrid（混合）<br>sample（样品） |
| `business_model` | 业务模式 | production（自己生产）<br>procurement（外部采购）<br>mixed（部分生产+部分采购） |

---

### 2. 订单类型配置表

```sql
CREATE TABLE order_type_configs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_type TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  description TEXT,
  
  -- 状态流程配置
  enabled_statuses JSONB NOT NULL,
  /* 示例:
    ["draft", "confirmed", "procurement", "ready_to_ship", "shipped", "delivered", "completed"]
  */
  
  -- 文档要求配置
  required_documents JSONB,
  /* 示例:
    {
      "confirmed": ["proforma_invoice", "customer_po", "deposit_receipt"],
      "procurement": ["purchase_order"],
      "ready_to_ship": ["qc_report"]
    }
  */
  
  -- 阶段任务配置
  stage_tasks JSONB,
  /* 示例:
    {
      "procurement": ["创建采购订单", "跟进供应商生产", "验货"],
      "ready_to_ship": ["质检", "包装"]
    }
  */
  
  -- UI配置
  color_scheme TEXT, -- primary, secondary, success, warning
  icon TEXT,
  
  -- 是否启用
  is_active BOOLEAN DEFAULT true,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 插入默认配置
INSERT INTO order_type_configs (order_type, display_name, description, enabled_statuses, color_scheme, icon) VALUES
-- 生产型订单
('manufacturing', '生产型订单', '自己工厂生产的订单', 
 '["draft", "confirmed", "in_production", "ready_to_ship", "shipped", "delivered", "completed"]',
 'primary', '🏭'),

-- 贸易型订单（纯采购）
('trading', '贸易型订单', '从供应商采购后转售的订单',
 '["draft", "confirmed", "procurement", "ready_to_ship", "shipped", "delivered", "completed"]',
 'secondary', '🛒'),

-- 混合型订单
('hybrid', '混合型订单', '部分生产+部分采购的订单',
 '["draft", "confirmed", "in_production", "procurement", "ready_to_ship", "shipped", "delivered", "completed"]',
 'warning', '🔀'),

-- 样品订单
('sample', '样品订单', '小批量样品订单，流程简化',
 '["draft", "confirmed", "in_production", "shipped", "delivered", "completed"]',
 'success', '📦');
```

---

## 🔄 不同订单类型的流程对比

### 生产型订单流程 🏭

```
草稿 (draft)
  ↓
已确认 (confirmed)
  ├─ 必需文档: PI, 客户PO, 定金凭证
  └─ 任务: 签订合同
  ↓
生产中 (in_production) ⭐
  ├─ 必需文档: 采购订单（原材料）
  ├─ 可选文档: 生产计划, 生产进度报告
  └─ 任务: 
      • 创建原材料采购订单
      • 制定生产计划
      • 车间生产
      • 生产进度追踪
      • 内部质检
  ↓
待发货 (ready_to_ship)
  ├─ 必需文档: 质检报告
  └─ 任务: 成品验收, 包装
  ↓
已发货 (shipped)
  └─ ... (后续流程相同)
```

### 贸易型订单流程 🛒

```
草稿 (draft)
  ↓
已确认 (confirmed)
  ├─ 必需文档: PI, 客户PO, 定金凭证
  └─ 任务: 签订合同
  ↓
采购中 (procurement) ⭐
  ├─ 必需文档: 供应商采购订单
  ├─ 可选文档: 供应商合同
  └─ 任务:
      • 选择供应商
      • 下采购订单
      • 跟进供应商生产
      • 付款给供应商
      • 供应商发货到仓库
      • 验货 (Third-party QC)
  ↓
待发货 (ready_to_ship)
  ├─ 必需文档: 供应商质检报告 or 第三方验货报告
  └─ 任务: 验货确认, 重新包装(如需)
  ↓
已发货 (shipped)
  └─ ... (后续流程相同)
```

### 混合型订单流程 🔀

```
草稿 (draft)
  ↓
已确认 (confirmed)
  ↓
生产+采购并行 (in_production + procurement)
  ├─ 生产部分:
  │   └─ 自己生产的产品A
  │       └─ 生产计划, 车间生产
  │
  └─ 采购部分:
      └─ 从供应商采购的产品B、C
          └─ 采购订单, 验货
  ↓
待发货 (ready_to_ship)
  └─ 所有产品齐全后发货
```

### 样品订单流程 📦

```
草稿 (draft)
  ↓
已确认 (confirmed)
  ├─ 必需文档: PI, 客户PO（简化）
  └─ 任务: 快速确认
  ↓
生产中 (in_production)
  └─ 任务: 快速打样（跳过详细生产计划）
  ↓
已发货 (shipped)
  └─ 快速发货（通常用快递，跳过质检等环节）
  ↓
已交付 (delivered)
  ↓
已完成 (completed)
```

---

## 📊 状态映射表

| 通用状态 | 生产型 | 贸易型 | 混合型 | 样品型 |
|---------|-------|-------|-------|-------|
| draft | ✅ 草稿 | ✅ 草稿 | ✅ 草稿 | ✅ 草稿 |
| confirmed | ✅ 已确认 | ✅ 已确认 | ✅ 已确认 | ✅ 已确认 |
| **in_production** | ✅ 生产中 | - | ✅ 生产中 | ✅ 打样中 |
| **procurement** | - | ✅ 采购中 | ✅ 采购中 | - |
| ready_to_ship | ✅ 待发货 | ✅ 待发货 | ✅ 待发货 | - |
| shipped | ✅ 已发货 | ✅ 已发货 | ✅ 已发货 | ✅ 已发货 |
| delivered | ✅ 已交付 | ✅ 已交付 | ✅ 已交付 | ✅ 已交付 |
| completed | ✅ 已完成 | ✅ 已完成 | ✅ 已完成 | ✅ 已完成 |

**说明**：
- ✅ 表示该状态启用
- `-` 表示该状态不适用/跳过

---

## 🎨 UI 设计

### 1. 创建订单时选择类型

```
┌──────────────────────────────────────────────────────────┐
│  创建订单 - 选择订单类型                     [✕ 关闭]   │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                            │
│  请选择订单类型，系统将根据类型配置相应的流程：            │
│                                                            │
│  ┌────────────────────────────────────────────────────┐  │
│  │  🏭 生产型订单 (Manufacturing)                     │  │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │  │
│  │  适用于: 自己工厂生产的产品                        │  │
│  │  流程包括: 生产计划 → 车间生产 → 质检 → 发货      │  │
│  │  周期: 通常30-60天                                 │  │
│  │  [选择此类型 →]                                    │  │
│  └────────────────────────────────────────────────────┘  │
│                                                            │
│  ┌────────────────────────────────────────────────────┐  │
│  │  🛒 贸易型订单 (Trading)  ⭐ 推荐                  │  │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │  │
│  │  适用于: 从供应商采购后转售给客户                  │  │
│  │  流程包括: 采购订单 → 验货 → 发货                 │  │
│  │  周期: 通常15-30天                                 │  │
│  │  优势: 流程简化，无需生产管理                      │  │
│  │  [选择此类型 →]                                    │  │
│  └────────────────────────────────────────────────────┘  │
│                                                            │
│  ┌────────────────────────────────────────────────────┐  │
│  │  🔀 混合型订单 (Hybrid)                            │  │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │  │
│  │  适用于: 部分产品自己生产+部分采购                 │  │
│  │  流程包括: 生产+采购并行 → 全部齐全后发货          │  │
│  │  [选择此类型 →]                                    │  │
│  └────────────────────────────────────────────────────┘  │
│                                                            │
│  ┌────────────────────────────────────────────────────┐  │
│  │  📦 样品订单 (Sample)                              │  │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │  │
│  │  适用于: 小批量样品，快速交付                      │  │
│  │  流程简化: 确认 → 打样 → 快递发货                 │  │
│  │  [选择此类型 →]                                    │  │
│  └────────────────────────────────────────────────────┘  │
│                                                            │
│  💡 提示: 订单类型会影响流程步骤和文档要求，              │
│          创建后可以在订单详情中修改。                     │
│                                                            │
│  [取消]                                      [下一步 →]   │
│                                                            │
└──────────────────────────────────────────────────────────┘
```

### 2. 订单详情页 - 根据类型显示不同内容

#### 贸易型订单 - 采购中阶段

```
┌─────────────────────────────────────────────────────────┐
│  订单 ORD-2025-00001            🛒 贸易型订单           │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  📊 订单进度                                              │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  ✅──────→ 🔄──────→ ⏳──────→ ⏳──────→ ⏳           │
│  已确认     采购中    待发货    已发货    已交付          │
│  100%      60%       0%        0%        0%              │
│                                                           │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  🛒 采购中阶段                              完成度: 60%  │
│  ┌───────────────────────────────────────────────────┐  │
│  │  关键任务:                                          │  │
│  │  ✅ 创建供应商采购订单  (已完成)                   │  │
│  │  ✅ 付款给供应商        (已完成)                   │  │
│  │  🔄 跟进供应商生产      (进行中 - 80%)             │  │
│  │  ⏳ 供应商发货到仓库    (待开始)                   │  │
│  │  ⏳ 第三方验货          (待开始)                   │  │
│  │                                                     │  │
│  │  必需文档:                                          │  │
│  │  ✅ 供应商采购订单 PO-SUP-001  [查看详情]          │  │
│  │     供应商: XYZ工厂  |  金额: ¥150,000            │  │
│  │                                                     │  │
│  │  推荐文档:                                          │  │
│  │  ⏳ 供应商合同 - 未上传  [上传]                    │  │
│  │  ⏳ 付款凭证 - 未上传  [上传]                      │  │
│  │                                                     │  │
│  │  [推进到"待发货" →]                                │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  💡 贸易型订单特点:                                       │
│  • 无需生产计划和车间管理                                │
│  • 重点跟进供应商生产进度                                │
│  • 建议安排第三方验货                                    │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

#### 生产型订单 - 生产中阶段

```
┌─────────────────────────────────────────────────────────┐
│  订单 ORD-2025-00002            🏭 生产型订单           │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  🏭 生产中阶段                              完成度: 75%  │
│  ┌───────────────────────────────────────────────────┐  │
│  │  关键任务:                                          │  │
│  │  ✅ 制定生产计划        (已完成)                   │  │
│  │  ✅ 采购原材料          (已完成)                   │  │
│  │  🔄 车间生产            (进行中 - 75%)             │  │
│  │  ⏳ 内部质检            (待开始)                   │  │
│  │                                                     │  │
│  │  必需文档:                                          │  │
│  │  ✅ 原材料采购订单 (2个)  [查看详情]               │  │
│  │                                                     │  │
│  │  推荐文档:                                          │  │
│  │  ✅ 生产计划表  [查看]                             │  │
│  │  🔄 生产进度报告 (3份)  [查看最新]                │  │
│  │                                                     │  │
│  │  生产进度追踪:                                      │  │
│  │  ┌─────────────────────────────────────────────┐  │  │
│  │  │ 产品A: ████████░░ 80%                        │  │  │
│  │  │ 产品B: ██████████ 100% ✅                    │  │  │
│  │  │ 产品C: ██████░░░░ 60%                        │  │  │
│  │  └─────────────────────────────────────────────┘  │  │
│  │                                                     │  │
│  │  [推进到"待发货" →]                                │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

---

## 🔧 业务逻辑实现

### 1. 状态推进规则

```javascript
// 根据订单类型获取允许的下一状态
function getAllowedNextStatuses(order) {
  const currentStatus = order.status;
  const orderType = order.order_type;
  
  // 从配置表加载该订单类型的状态流程
  const config = await getOrderTypeConfig(orderType);
  const statuses = config.enabled_statuses;
  
  // 找到当前状态的下一个状态
  const currentIndex = statuses.indexOf(currentStatus);
  if (currentIndex === -1 || currentIndex === statuses.length - 1) {
    return [];
  }
  
  return [statuses[currentIndex + 1]];
}

// 示例
// 贸易型订单，当前状态: confirmed
getAllowedNextStatuses({
  status: 'confirmed',
  order_type: 'trading'
});
// 返回: ['procurement']

// 生产型订单，当前状态: confirmed  
getAllowedNextStatuses({
  status: 'confirmed',
  order_type: 'manufacturing'
});
// 返回: ['in_production']
```

### 2. 文档要求获取

```javascript
// 根据订单类型和状态获取文档要求
async function getRequiredDocuments(orderType, status) {
  const config = await getOrderTypeConfig(orderType);
  return config.required_documents[status] || [];
}

// 示例
// 贸易型订单，采购中阶段
await getRequiredDocuments('trading', 'procurement');
// 返回: ['supplier_purchase_order', 'supplier_contract']

// 生产型订单，生产中阶段
await getRequiredDocuments('manufacturing', 'in_production');
// 返回: ['purchase_order', 'production_plan']
```

### 3. 采购订单关联逻辑

```javascript
// 创建采购订单时，根据订单类型设置用途
async function createPurchaseOrder(orderData) {
  const purchaseOrder = {
    order_id: orderData.order_id,
    supplier_id: orderData.supplier_id,
    
    // 根据订单类型设置采购用途
    purpose: orderData.order_type === 'manufacturing' 
      ? 'raw_materials'  // 原材料采购
      : 'finished_goods', // 成品采购
    
    items: orderData.items,
    total_amount: orderData.total_amount
  };
  
  return await db.purchase_orders.create(purchaseOrder);
}
```

---

## 📋 文档要求对比

### 生产型订单

| 阶段 | 必需文档 | 可选文档 |
|------|---------|---------|
| 已确认 | PI, 客户PO, 定金凭证 | 合同 |
| 生产中 | **原材料采购订单** ⭐ | 生产计划, 生产进度报告 |
| 待发货 | **质检报告(自己质检)** ⭐ | 成品照片 |
| 已发货 | 商业发票, 装箱单, 提单, 报关单 | 原产地证 |

### 贸易型订单

| 阶段 | 必需文档 | 可选文档 |
|------|---------|---------|
| 已确认 | PI, 客户PO, 定金凭证 | 合同 |
| 采购中 | **供应商采购订单** ⭐ | 供应商合同, 付款凭证 |
| 待发货 | **第三方验货报告** ⭐ | 供应商质检报告 |
| 已发货 | 商业发票, 装箱单, 提单, 报关单 | 原产地证 |

**关键区别**：
- 生产型：采购**原材料**，需要自己**质检**
- 贸易型：采购**成品**，建议**第三方验货**

---

## 🎯 实施建议

### P0（核心功能）- 支持贸易型订单
1. ✅ 在 `orders` 表添加 `order_type` 字段
2. ✅ 创建 `order_type_configs` 配置表
3. ✅ 创建订单时选择类型
4. ✅ 根据类型显示不同的状态流程
5. ✅ 新增 `procurement`（采购中）状态

### P1（重要功能）- 完善配置
6. 根据订单类型加载文档要求
7. UI根据类型显示对应的任务和提示
8. 采购订单区分"原材料"和"成品"
9. 订单类型修改功能

### P2（高级功能）- 混合型和样品
10. 支持混合型订单（部分生产+部分采购）
11. 支持样品订单（流程简化）
12. 订单类型转换（如贸易订单改为生产订单）

---

## 💡 总结

**核心思想**：
- ✅ 通过**订单类型配置**实现灵活流程
- ✅ **保留所有功能**（生产、采购都保留）
- ✅ 根据订单类型**动态显示**相关功能
- ✅ 一套系统**同时支持**生产和贸易两种模式

**优势**：
- 🎯 灵活适应不同业务场景
- 📊 流程清晰，各司其职
- 🔧 易于扩展新类型
- 👥 用户体验友好（只看到相关功能）

这样设计后，贸易型订单不会被生产相关的功能干扰，而生产型订单依然保留完整的生产管理功能！🎉
