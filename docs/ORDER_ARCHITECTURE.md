# 订单系统架构设计 - 关系说明

## 核心问题

**❓ 订单的所有功能是否都整合在一个订单中？**
**❓ 订单和报关是一对一的关系吗？**

---

## ✅ 正确的架构设计

### 关系层级

```
订单 (Order) 1:N
    ↓
发货批次 (Shipment) 1:1
    ↓
报关记录 (Customs Clearance)
```

### 为什么不是 1:1 关系？

#### 实际业务场景

**场景1：分批发货**
```
订单 ORD-2025-00001: 100台工业电机
├─ 批次1 (2025-02-10): 发货50台
│   ├─ 商业发票: CI-00001-1 ($50,000)
│   ├─ 报关单: 深圳海关-2301111111
│   ├─ 集装箱: CSNU111111
│   └─ 提单: BL-111111
│
└─ 批次2 (2025-03-15): 发货50台
    ├─ 商业发票: CI-00001-2 ($50,000)
    ├─ 报关单: 深圳海关-2302222222
    ├─ 集装箱: CSNU222222
    └─ 提单: BL-222222
```

**原因**：
- 客户要求分批交货
- 生产周期限制（第一批先完成）
- 降低库存压力
- 分散物流风险

**场景2：不同运输方式**
```
订单 ORD-2025-00002: 急件 + 普通货
├─ 批次1: 急件 - 空运
│   └─ 运单: AWB-111111
│
└─ 批次2: 普通货 - 海运
    └─ 提单: BL-222222
```

**场景3：不同目的地**
```
订单 ORD-2025-00003: 配送到3个仓库
├─ 批次1 → 德国汉堡仓库
├─ 批次2 → 荷兰鹿特丹仓库
└─ 批次3 → 比利时安特卫普仓库
```

---

## 🗂️ 数据库架构设计

### 1. 订单主表 (orders)

```sql
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL, -- ORD-2025-00001
  
  -- 订单基本信息
  customer_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  status TEXT NOT NULL, -- draft, confirmed, in_production, shipped, delivered, completed
  
  -- 金额信息
  total_amount NUMERIC(15,2),
  currency TEXT DEFAULT 'USD',
  paid_amount NUMERIC(15,2) DEFAULT 0,
  
  -- 交货信息
  incoterm TEXT,
  payment_term TEXT,
  expected_delivery_date DATE,
  
  created_at TIMESTAMP DEFAULT NOW()
);
```

**特点**：
- 订单是业务主体
- 管理整体状态和金额
- 不直接存储物流和报关信息

---

### 2. 发货批次表 (shipments) ⭐

```sql
CREATE TABLE shipments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  shipment_number TEXT UNIQUE NOT NULL, -- SHP-2025-00001-1, SHP-2025-00001-2
  
  -- 批次信息
  batch_number INTEGER, -- 1, 2, 3...
  description TEXT, -- "第一批发货 - 急件"
  
  -- 发货产品明细
  shipment_items JSONB,
  /* 示例:
    [
      {"order_item_id": "item-123", "product_name": "Industrial Motor", "quantity": 50},
      {"order_item_id": "item-456", "product_name": "Control Panel", "quantity": 10}
    ]
  */
  
  -- 运输信息
  shipping_method TEXT NOT NULL, -- sea, air, express
  departure_port TEXT,
  destination_port TEXT,
  
  -- 集装箱信息（海运）
  container_number TEXT,
  container_type TEXT, -- 20GP, 40GP, 40HQ
  seal_number TEXT,
  
  -- 船舶/航班信息
  vessel_name TEXT, -- 船名或航班号
  voyage_number TEXT,
  
  -- 关键日期
  actual_departure_date DATE,
  estimated_arrival_date DATE,
  actual_arrival_date DATE,
  
  -- 提单信息
  bl_number TEXT,
  bl_type TEXT,
  bl_file_id TEXT,
  
  -- 状态
  status TEXT, -- preparing, customs_clearing, loaded, in_transit, arrived, delivered
  
  -- 货代信息
  freight_forwarder_name TEXT,
  
  created_at TIMESTAMP DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_shipments_order_id ON shipments(order_id);
```

**关键点**：
- ✅ 每个批次独立管理
- ✅ 记录本批次的产品和数量
- ✅ 独立的提单和集装箱信息
- ✅ 一个订单可以有多个批次

---

### 3. 报关记录表 (customs_clearance)

```sql
CREATE TABLE customs_clearance (
  id TEXT PRIMARY KEY,
  shipment_id TEXT NOT NULL REFERENCES shipments(id), -- ⭐ 关联到批次
  order_id TEXT NOT NULL REFERENCES orders(id), -- 冗余字段，方便查询
  
  -- 报关信息
  customs_declaration_no TEXT, -- 报关单号
  declaration_date DATE,
  customs_office TEXT, -- 深圳海关、上海海关
  
  -- 商业发票
  commercial_invoice_no TEXT, -- CI-2025-00001-1
  commercial_invoice_file_id TEXT,
  
  -- 装箱单
  packing_list_file_id TEXT,
  
  -- 报关单
  customs_declaration_file_id TEXT,
  
  -- 状态
  status TEXT, -- preparing, submitted, cleared, rejected
  clearance_date DATE,
  
  -- 报关行
  customs_broker TEXT,
  
  created_at TIMESTAMP DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_customs_clearance_shipment_id ON customs_clearance(shipment_id);
CREATE INDEX idx_customs_clearance_order_id ON customs_clearance(order_id);
```

**关键点**：
- ✅ 每个发货批次对应一次报关
- ✅ 报关文档独立（每批次独立的CI、装箱单）
- ✅ 通过 shipment_id 关联到具体批次

---

### 4. 商业发票表 (invoices)

```sql
CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT UNIQUE NOT NULL,
  invoice_type TEXT NOT NULL, -- proforma, commercial
  
  order_id TEXT NOT NULL REFERENCES orders(id),
  shipment_id TEXT, -- ⭐ 商业发票关联到批次，PI则为NULL
  
  -- 金额信息
  total_amount NUMERIC(15,2),
  currency TEXT,
  
  -- 状态
  status TEXT, -- draft, issued, sent, confirmed
  issue_date DATE,
  
  -- PDF文件
  pdf_file_id TEXT,
  
  created_at TIMESTAMP DEFAULT NOW()
);
```

**关键点**：
- ✅ **形式发票 (PI)**：整个订单一份，shipment_id = NULL
- ✅ **商业发票 (CI)**：每个批次一份，关联到 shipment_id
- ✅ 发票编号规则：
  - PI: `PI-2025-00001`
  - CI: `CI-2025-00001-1`, `CI-2025-00001-2` (按批次递增)

---

## 📊 完整的业务流程

### 订单生命周期

```
1. 创建订单 (Order Created)
   └─→ 订单号: ORD-2025-00001
       总金额: $100,000
       100台电机

2. 订单确认 (Order Confirmed)
   ├─→ 生成形式发票 PI-2025-00001
   ├─→ 客户签订合同
   └─→ 收到30%定金

3. 生产中 (In Production)
   ├─→ 创建采购订单
   ├─→ 原材料到货
   └─→ 第一批50台完成生产 ✅

4. 创建第一批次发货 (Create Shipment #1)
   ├─→ 批次号: SHP-2025-00001-1
   ├─→ 发货产品: 50台电机
   ├─→ 生成商业发票: CI-2025-00001-1 ($50,000)
   ├─→ 生成装箱单
   └─→ 报关申报
       └─→ 报关单号: 深圳海关-2301111111
           └─→ 海关放行 ✅
               └─→ 装柜: CSNU111111
                   └─→ 提单: BL-111111
                       └─→ 船舶离港 🚢

5. 第二批生产完成
   └─→ 剩余50台完成 ✅

6. 创建第二批次发货 (Create Shipment #2)
   ├─→ 批次号: SHP-2025-00001-2
   ├─→ 发货产品: 50台电机
   ├─→ 生成商业发票: CI-2025-00001-2 ($50,000)
   ├─→ 生成装箱单
   └─→ 报关申报
       └─→ 报关单号: 深圳海关-2302222222
           └─→ 海关放行 ✅
               └─→ 装柜: CSNU222222
                   └─→ 提单: BL-222222
                       └─→ 船舶离港 🚢

7. 两批次全部到港
   ├─→ 批次1到达德国 ✅
   └─→ 批次2到达德国 ✅

8. 客户提货
   └─→ 所有货物交付完成 ✅

9. 收齐尾款
   └─→ 订单完成 🎉
```

---

## 🎨 订单详情页 UI 设计

### Tab 结构

```
订单详情页
├─ Tab 1: 概览
├─ Tab 2: 产品明细
├─ Tab 3: 成本明细
├─ Tab 4: 文档管理
├─ Tab 5: 财务信息
│   ├─ 收款记录
│   ├─ 成本分析
│   └─ 发票管理
│       ├─ PI-2025-00001 (形式发票)
│       ├─ CI-2025-00001-1 (商业发票-批次1)
│       └─ CI-2025-00001-2 (商业发票-批次2)
│
├─ Tab 6: 发货批次 ⭐ (重点)
│   ├─ 批次总览
│   │   └─ 共2批，已发货2批
│   │
│   ├─ [批次1] [批次2] ← Tab切换
│   │
│   ├─ 批次1详情
│   │   ├─ 发货产品: 50台电机
│   │   ├─ 报关信息
│   │   │   ├─ 报关单号: 2301111111
│   │   │   ├─ 商业发票: CI-00001-1
│   │   │   └─ 状态: 已放行
│   │   ├─ 物流信息
│   │   │   ├─ 集装箱: CSNU111111
│   │   │   ├─ 提单: BL-111111
│   │   │   └─ 状态: 已交付
│   │   └─ 装柜照片
│   │
│   └─ 批次2详情
│       └─ (同上)
│
├─ Tab 7: 活动日志
└─ Tab 8: 相关记录
```

### 发货批次Tab详细设计

```
┌─────────────────────────────────────────────────────────┐
│  发货批次管理                          [➕ 创建新批次]  │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  📊 批次总览                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  订单总量: 100台电机                               │  │
│  │  已发货:   100台 (100%)  🟢                       │  │
│  │  待发货:   0台                                     │  │
│  │                                                     │  │
│  │  总批次: 2批  |  全部已交付 ✅                     │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  ┌─ 批次选择 Tab: [批次1 ✅] [批次2 ✅] ─────────────┐  │
│                                                           │
│  📦 批次 1 详情                      SHP-2025-00001-1   │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  发货产品:                                                │
│  ┌───────────────────────────────────────────────────┐  │
│  │  • Industrial Motor - 50台 (订单总量: 100台)      │  │
│  │  • Control Panel - 10台 (订单总量: 20台)          │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  📋 报关信息                          状态: 🟢 已放行   │
│  ┌───────────────────────────────────────────────────┐  │
│  │  报关单号:     2301111111                          │  │
│  │  商业发票:     CI-2025-00001-1  |  $52,500        │  │
│  │  报关日期:     2025-02-10                          │  │
│  │  海关:         深圳海关                            │  │
│  │  放行日期:     2025-02-11  ✅                      │  │
│  │                                                     │  │
│  │  📄 文档:                                           │  │
│  │    • 商业发票 CI-00001-1.pdf  [下载]              │  │
│  │    • 装箱单 PL-00001-1.pdf  [下载]                │  │
│  │    • 报关单 CD-2301111111.pdf  [下载]             │  │
│  │                                                     │  │
│  │  [查看完整报关记录 →]                              │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  🚢 物流信息                          状态: 🟢 已交付   │
│  ┌───────────────────────────────────────────────────┐  │
│  │  运输方式:     海运 (Sea Freight)                  │  │
│  │  船名/航次:    COSCO GLORY / 025E                  │  │
│  │                                                     │  │
│  │  集装箱:       CSNU111111 (40HQ)                   │  │
│  │  铅封号:       SZ111111                            │  │
│  │                                                     │  │
│  │  起运港:       深圳盐田港                          │  │
│  │  目的港:       德国汉堡港                          │  │
│  │                                                     │  │
│  │  离港日期:     2025-02-12  ✅                      │  │
│  │  到港日期:     2025-03-14  ✅                      │  │
│  │  交付日期:     2025-03-16  ✅                      │  │
│  │                                                     │  │
│  │  提单号:       BL-111111 (正本)                    │  │
│  │  📄 提单文件: BL-111111.pdf  [下载] [发送客户]    │  │
│  │                                                     │  │
│  │  [查看物流追踪 →]                                  │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  📸 装柜照片 (6张)                                        │
│  ┌───────────────────────────────────────────────────┐  │
│  │  🖼️ [空柜] 🖼️ [装货中] 🖼️ [装柜完成]              │  │
│  │  🖼️ [封柜] 🖼️ [铅封]   🖼️ [运往码头]              │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

---

## 🔑 核心要点总结

### 1. 关系设计 ⭐

```
订单 (1) ──< 发货批次 (N)
             └──< 报关记录 (1:1)
             └──< 商业发票 (1:1)
```

- ✅ 一个订单可以有多个发货批次
- ✅ 每个批次独立报关
- ✅ 每个批次独立的商业发票

### 2. 文档关联

| 文档类型 | 关联对象 | 数量 | 说明 |
|---------|---------|------|-----|
| 形式发票 (PI) | Order | 1份 | 整个订单一份 |
| 客户PO | Order | 1份 | 整个订单一份 |
| 商业发票 (CI) | Shipment | N份 | 每个批次一份 |
| 装箱单 | Shipment | N份 | 每个批次一份 |
| 报关单 | Shipment | N份 | 每个批次一份 |
| 提单 | Shipment | N份 | 每个批次一份 |

### 3. 状态管理

**订单状态**（宏观）：
- draft → confirmed → in_production → **partially_shipped** → shipped → delivered → completed

**批次状态**（微观）：
- preparing → customs_clearing → loaded → in_transit → arrived → delivered

**订单状态判断逻辑**：
```javascript
// 如果有任意批次已发货，但不是全部
if (someBatchesShipped && !allBatchesShipped) {
  orderStatus = 'partially_shipped';
}

// 如果所有批次都已发货
if (allBatchesShipped && !allBatchesDelivered) {
  orderStatus = 'shipped';
}

// 如果所有批次都已交付
if (allBatchesDelivered) {
  orderStatus = 'delivered';
}
```

### 4. 收款管理

**收款不受发货批次影响**：
- 收款记录关联到订单 (order_id)
- 不关联到批次
- 按合同约定的付款条件收款

**示例**：
```
订单总额: $100,000
├─ 定金30%: $30,000 (订单确认时)
├─ 进度款40%: $40,000 (第一批发货前)
└─ 尾款30%: $30,000 (全部货物到港后)
```

---

## 💡 实施建议

### P0（核心功能）
1. ✅ 订单基础管理
2. ✅ 发货批次表设计
3. ✅ 报关记录关联到批次
4. ✅ 商业发票分批次生成

### P1（重要功能）
5. 发货批次UI - Tab设计
6. 批次创建向导
7. 批次产品选择（从order_items中选择）
8. 批次状态追踪

### P2（高级功能）
9. 自动判断订单整体状态
10. 批次间依赖管理
11. 分批收款提醒

---

**总结**：订单是业务主体，发货批次是物理执行单位。每个批次独立报关、独立物流，但都服务于同一个订单。这样的设计既符合实际业务，又保证了灵活性！🎯
