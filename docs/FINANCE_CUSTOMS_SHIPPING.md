# 订单财务、报关和发货流程指南

## 1. 财务管理流程

### 1.1 收款管理

#### 收款阶段划分
```
订单确认 → 预付款(30%) → 生产中(可能有进度款) → 发货前尾款(70%) → 全款收齐
```

#### 收款记录表 (order_payments)
```sql
CREATE TABLE order_payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  
  -- 收款类型
  payment_type TEXT, -- deposit(定金), progress(进度款), final(尾款), full(全款)
  payment_method TEXT, -- T/T, L/C, PayPal, Western_Union
  amount NUMERIC(15,2),
  currency TEXT DEFAULT 'USD',
  
  -- 银行信息
  bank_transaction_id TEXT, -- 银行流水号
  receiving_bank TEXT,
  payment_date DATE,
  
  -- 凭证文档
  receipt_files JSONB, -- 多个文件ID: ["file-123", "file-456"]
  
  -- 审核状态
  verification_status TEXT, -- pending, verified, rejected
  verified_by UUID,
  verified_at TIMESTAMP,
  
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### 收款流程
1. **财务收到银行到账通知**
2. **记录收款**：
   - 填写收款金额、日期
   - 上传银行回单/流水截图
   - 填写银行流水号
3. **财务审核**：
   - 核对金额
   - 确认到账
   - 标记为"已核实"
4. **系统自动**：
   - 更新订单 `paid_amount`
   - 计算余额
   - 如全款收齐，提示可推进到"已完成"

#### 开票管理

**形式发票 (Proforma Invoice / PI)**
- 时机：订单确认前
- 用途：客户申请信用证、外汇、内部审批
- 内容：产品明细、金额、付款条款、交货期
- 状态：草稿 → 已发送 → 客户确认

**商业发票 (Commercial Invoice)**
- 时机：货物发货时
- 用途：报关、清关、收汇
- 内容：完整的产品信息、HS编码、原产地
- 状态：已开具 → 已报关 → 已清关
- ⚠️ **关联关系**：分批发货时，每批货物对应独立的商业发票

**数据库设计**：
```sql
-- 发票表
CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT UNIQUE NOT NULL, -- PI-2025-00001, CI-2025-00001-1, CI-2025-00001-2
  invoice_type TEXT NOT NULL, -- proforma, commercial
  order_id TEXT NOT NULL REFERENCES orders(id),
  shipment_id TEXT, -- 商业发票关联到发货批次（PI则为NULL）
  
  -- 基本信息
  issue_date DATE NOT NULL,
  due_date DATE,
  valid_until DATE, -- PI专用
  
  -- 金额
  subtotal NUMERIC(15,2),
  tax_amount NUMERIC(15,2),
  total_amount NUMERIC(15,2),
  currency TEXT DEFAULT 'USD',
  
  -- 付款条款
  payment_terms TEXT,
  
  -- 状态
  status TEXT, -- draft, issued, sent, confirmed, cancelled
  sent_date DATE,
  confirmed_date DATE,
  
  -- 文档
  pdf_file_id TEXT,
  
  -- 发送记录
  send_history JSONB, -- [{"date": "2025-01-10", "to": "customer@abc.com", "result": "success"}]
  
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 1.2 成本核算

#### 订单成本结构
```
总成本 = 产品成本 + 物流成本 + 其他费用
```

**产品成本**：
- 来源：采购订单实际成本
- 记录在：`order_cost_allocations` 表
- 包含：产品单价、数量、小计

**物流成本**：
- 国内运输费
- 出口报关费
- 港口费用
- 国际运费
- 保险费
- 目的港费用

**其他费用**：
- 质检费
- 认证费
- 单证费
- 银行手续费

#### 利润分析
```sql
-- 订单财务分析视图
CREATE VIEW order_financial_analysis AS
SELECT 
  o.id,
  o.order_number,
  o.total_amount as revenue,
  
  -- 成本计算
  COALESCE(SUM(oca.product_cost * oca.quantity), 0) as product_cost,
  COALESCE(SUM(oca.domestic_transport_allocated), 0) as domestic_transport,
  COALESCE(SUM(oca.customs_clearance_allocated), 0) as customs_cost,
  COALESCE(SUM(oca.international_freight_allocated), 0) as freight_cost,
  COALESCE(SUM(oca.insurance_allocated), 0) as insurance_cost,
  
  -- 总成本
  COALESCE(SUM(
    oca.product_cost * oca.quantity +
    oca.domestic_transport_allocated +
    oca.customs_clearance_allocated +
    oca.international_freight_allocated +
    oca.insurance_allocated
  ), 0) as total_cost,
  
  -- 利润
  o.total_amount - COALESCE(SUM(...), 0) as gross_profit,
  
  -- 利润率
  CASE 
    WHEN o.total_amount > 0 THEN
      ((o.total_amount - COALESCE(SUM(...), 0)) / o.total_amount * 100)
    ELSE 0
  END as profit_margin
  
FROM orders o
LEFT JOIN order_cost_allocations oca ON o.id = oca.order_id
GROUP BY o.id;
```

---

## 2. 报关流程

### 2.1 报关准备阶段

#### 时机
- 货物生产完成
- 质检合格
- 准备发货前

#### 必需文档清单
1. **商业发票 (Commercial Invoice)** ⭐
   - 抬头：出口商（我方）
   - 收货人：国外客户
   - 产品明细（含HS编码）
   - 金额、币种
   - 付款条款

2. **装箱单 (Packing List)** ⭐
   - 产品名称、规格
   - 数量、单位
   - 毛重、净重
   - 包装尺寸
   - 箱数、唛头

3. **报关委托书**
   - 委托报关行代理报关
   - 加盖公章

4. **报关单 (Customs Declaration)** ⭐
   - 由报关行制作
   - 需海关审核

5. **其他文档（视产品而定）**：
   - 原产地证 (C/O) - 客户清关用
   - 熏蒸证书 - 木质包装需要
   - 质检证书 - 部分产品需要
   - 出口许可证 - 受管制产品

### 2.2 报关流程

```
┌─────────────────────────────────────────────────────────────┐
│  报关完整流程                                                 │
└─────────────────────────────────────────────────────────────┘

1. 订舱 (Booking)
   └─→ 联系货代/船公司
       确认舱位、船期
       获取订舱确认书

2. 准备报关资料
   └─→ 制作商业发票
       制作装箱单
       签署报关委托书
       准备其他证书

3. 送货到仓库
   └─→ 将货物运到指定仓库
       提供装箱单
       仓库验货、点数

4. 报关行申报
   └─→ 报关行录入系统
       海关预录入
       等待海关审核

5. 海关审核
   ├─→ 正常放行
   │   └─→ 获得报关单（正本）
   │       盖海关放行章
   │       可以装运
   │
   └─→ 需要查验
       └─→ 海关查验
           如有问题，补充资料
           查验通过后放行

6. 装柜/装运
   └─→ 货物装入集装箱
       拍摄装柜照片
       封柜
       运往码头/机场

7. 获取提单
   └─→ 船公司签发提单 (B/L)
       或航空公司签发运单 (AWB)

8. 文档归档
   └─→ 报关单（正本）
       提单副本
       装柜照片
       保存到订单网盘
```

### 2.3 报关状态追踪

**重要说明**：
- ⚠️ 订单和报关**不是1:1关系**
- ✅ 一个订单可能分批发货，每批货物单独报关
- ✅ 报关记录关联到**发货批次(shipment)**，而不是直接关联订单

**数据库设计**：
```sql
-- 先创建发货批次表（核心表）
CREATE TABLE shipments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  shipment_number TEXT UNIQUE NOT NULL, -- SHP-2025-00001
  
  -- 批次信息
  batch_number INTEGER, -- 第几批（1, 2, 3...）
  description TEXT, -- 本批次说明
  
  -- 发货数量（从order_items中选择部分发货）
  shipment_items JSONB, -- [{"order_item_id": "xxx", "quantity": 50}]
  
  -- 运输方式
  shipping_method TEXT NOT NULL, -- sea, air, land, express
  
  -- 货代信息
  freight_forwarder_id UUID,
  freight_forwarder_name TEXT,
  
  -- 订舱信息
  booking_number TEXT,
  booking_date DATE,
  
  -- 集装箱信息（海运）
  container_number TEXT,
  container_type TEXT,
  seal_number TEXT,
  
  -- 运输信息
  vessel_name TEXT,
  voyage_number TEXT,
  departure_port TEXT,
  destination_port TEXT,
  
  -- 关键日期
  estimated_departure_date DATE,
  actual_departure_date DATE,
  estimated_arrival_date DATE,
  actual_arrival_date DATE,
  
  -- 提单信息
  bl_number TEXT,
  bl_type TEXT,
  bl_issue_date DATE,
  bl_file_id TEXT,
  
  -- 状态
  status TEXT, -- preparing, booked, customs_clearing, loaded, in_transit, arrived, delivered
  
  -- 装柜照片
  loading_photos JSONB,
  
  -- 追踪信息
  tracking_number TEXT,
  tracking_url TEXT,
  
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 报关记录关联到发货批次
CREATE TABLE customs_clearance (
  id TEXT PRIMARY KEY,
  shipment_id TEXT NOT NULL REFERENCES shipments(id), -- ⭐ 关联到发货批次
  order_id TEXT NOT NULL REFERENCES orders(id), -- 冗余字段，方便查询
  
  -- 报关信息
  customs_declaration_no TEXT, -- 报关单号
  declaration_date DATE,
  customs_office TEXT, -- 报关海关
  
  -- 状态
  status TEXT, -- preparing, submitted, under_review, inspecting, cleared, rejected
  
  -- 关键文档
  commercial_invoice_no TEXT, -- 本批次的商业发票号
  commercial_invoice_file_id TEXT,
  packing_list_file_id TEXT,
  customs_declaration_file_id TEXT,
  
  -- 查验信息
  inspection_required BOOLEAN DEFAULT false,
  inspection_date DATE,
  inspection_result TEXT,
  
  -- 放行信息
  clearance_date DATE,
  clearance_officer TEXT,
  
  -- 货代信息
  freight_forwarder_id UUID,
  customs_broker TEXT,
  
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_shipments_order_id ON shipments(order_id);
CREATE INDEX idx_customs_clearance_shipment_id ON customs_clearance(shipment_id);
CREATE INDEX idx_customs_clearance_order_id ON customs_clearance(order_id);
```

**报关状态说明**：
- `preparing` - 准备中（收集文档）
- `submitted` - 已申报（提交海关）
- `under_review` - 审核中（海关审核）
- `inspecting` - 查验中（海关查验）
- `cleared` - 已放行（可以装运）
- `rejected` - 被退单（需补充资料）

---

## 3. 发货流程

### 3.1 发货准备

#### 发货前检查清单
- ✅ 质检报告已出具
- ✅ 客户验货通过（如需）
- ✅ 预付款已到账（根据合同）
- ✅ 报关资料已准备
- ✅ 包装符合要求
- ✅ 唛头正确

### 3.2 海运流程 (Sea Freight)

```
1. 订舱 (Booking)
   ├─→ 联系货代
   ├─→ 提供订舱信息：
   │   • 起运港、目的港
   │   • 货物信息（品名、重量、体积）
   │   • 柜型（20GP/40GP/40HQ）
   │   • 要求船期
   └─→ 获得订舱确认 (S/O - Shipping Order)

2. 送货入仓
   ├─→ 根据S/O送货到指定仓库
   ├─→ 提供装箱单
   └─→ 仓库验收

3. 报关
   ├─→ 提交报关资料给货代
   ├─→ 货代安排报关
   └─→ 等待海关放行

4. 装柜 (Container Loading)
   ├─→ 仓库安排装柜
   ├─→ 拍摄装柜照片
   │   • 装柜前（空柜）
   │   • 装柜中（货物堆放）
   │   • 装柜后（封柜）
   └─→ 封柜、铅封

5. 运输
   ├─→ 集装箱运往码头
   ├─→ 装船
   ├─→ 船舶离港
   └─→ 海上运输

6. 提单签发 (B/L - Bill of Lading)
   ├─→ 船公司签发提单
   ├─→ 提单类型：
   │   • 正本提单（Original B/L）
   │   • 电放提单（Telex Release）
   │   • Sea Waybill（海运单）
   └─→ 快递给客户或代理

7. 目的港
   ├─→ 船舶到港
   ├─→ 通知客户到港信息
   └─→ 客户安排清关、提货
```

### 3.3 空运流程 (Air Freight)

```
1. 订舱
   └─→ 联系货代或航空公司
       确认航班、舱位

2. 送货到机场仓库
   └─→ 提供装箱单
       仓库验货

3. 报关
   └─→ 空运报关（流程同海运）

4. 装机
   └─→ 货物装上飞机
       起飞

5. 运单签发 (AWB - Air Waybill)
   └─→ 航空公司签发运单
       快递给客户

6. 目的机场
   └─→ 飞机到达
       通知客户
       客户清关、提货
```

### 3.4 物流追踪

**说明**：物流信息已整合在 `shipments` 表中（见2.3节）

**物流状态**：
- `booked` - 已订舱
- `loaded` - 已装柜/装机
- `in_transit` - 运输中
- `arrived` - 已到港
- `delivered` - 已交付（客户提货）

### 3.5 到港通知

**功能**：
- 货物到港后自动通知
- 包含信息：
  - 船名/航班号
  - 到港日期
  - 提单号
  - 货物信息
  - 清关所需文档

**通知渠道**：
- 系统内消息
- 邮件通知
- 微信/WhatsApp 消息

---

## 4. 订单详情页展示

### 4.1 财务信息Tab

```
┌─────────────────────────────────────────────────────────┐
│  财务信息                                                 │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  💰 收款明细                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  订单总额:  $45,800.00                             │  │
│  │  已收金额:  $45,800.00  (100%) 🟢                 │  │
│  │  待收余额:  $0.00                                  │  │
│  │                                                     │  │
│  │  收款记录:                                          │  │
│  │  ✅ 2025-01-12  定金      $13,740 (30%)           │  │
│  │  ✅ 2025-02-15  尾款      $32,060 (70%)           │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  📊 成本分析                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  产品成本:      $32,150                            │  │
│  │  物流成本:      $3,200                             │  │
│  │  其他费用:      $450                               │  │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │  │
│  │  总成本:        $35,800                            │  │
│  │  销售收入:      $45,800                            │  │
│  │  毛利润:        $10,000                            │  │
│  │  利润率:        21.8% 📈                           │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  📄 发票管理                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  PI-2025-00001  (形式发票)                         │  │
│  │    日期: 2025-01-08  |  金额: $45,800             │  │
│  │    状态: ✅ 客户已确认  |  [查看PDF]              │  │
│  │                                                     │  │
│  │  CI-2025-00001  (商业发票)                         │  │
│  │    日期: 2025-02-10  |  金额: $45,800             │  │
│  │    状态: ✅ 已报关  |  [查看PDF]                   │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

### 4.2 报关信息Tab

```
┌─────────────────────────────────────────────────────────┐
│  报关信息                                                 │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  📋 报关概况                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  报关单号:     2301234567890                       │  │
│  │  报关日期:     2025-02-10                          │  │
│  │  报关海关:     深圳海关                            │  │
│  │  报关行:       深圳XX报关公司                      │  │
│  │  状态:         🟢 已放行                           │  │
│  │  放行日期:     2025-02-11                          │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  📄 报关文档                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  ✅ 商业发票 (Commercial Invoice)                  │  │
│  │     📄 Commercial_Invoice_CI-2025-00001.pdf       │  │
│  │     [📥 下载] [👁️ 预览]                           │  │
│  │                                                     │  │
│  │  ✅ 装箱单 (Packing List)                          │  │
│  │     📄 Packing_List_20250210.pdf                  │  │
│  │     [📥 下载] [👁️ 预览]                           │  │
│  │                                                     │  │
│  │  ✅ 报关单 (Customs Declaration)                   │  │
│  │     📄 Customs_Declaration_2301234567890.pdf      │  │
│  │     [📥 下载] [👁️ 预览]                           │  │
│  │                                                     │  │
│  │  ✅ 原产地证 (Certificate of Origin)               │  │
│  │     📄 CO_20250210.pdf                            │  │
│  │     [📥 下载] [👁️ 预览]                           │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  📊 报关流程追踪                                          │
│  ┌───────────────────────────────────────────────────┐  │
│  │  2025-02-10 10:00  ✅ 报关资料提交                 │  │
│  │  2025-02-10 14:30  ✅ 海关预录入完成               │  │
│  │  2025-02-10 16:00  ✅ 海关审核通过                 │  │
│  │  2025-02-11 09:00  ✅ 海关放行                     │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

### 4.3 物流信息Tab

```
┌─────────────────────────────────────────────────────────┐
│  物流信息                                                 │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                                           │
│  🚢 运输概况                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  运输方式:     海运 (Sea Freight)                  │  │
│  │  货代公司:     深圳XX货运代理                      │  │
│  │  订舱号:       SZFR20250210001                     │  │
│  │                                                     │  │
│  │  船名/航次:    COSCO GLORY / 025E                  │  │
│  │  集装箱号:     CSNU1234567                         │  │
│  │  集装箱类型:   40HQ                                │  │
│  │  铅封号:       SZ123456                            │  │
│  │                                                     │  │
│  │  起运港:       深圳盐田港                          │  │
│  │  目的港:       德国汉堡港                          │  │
│  │                                                     │  │
│  │  预计离港:     2025-02-12                          │  │
│  │  实际离港:     2025-02-12  ✅                      │  │
│  │  预计到港:     2025-03-15                          │  │
│  │  状态:         🚢 运输中                           │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  📄 提单信息                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  提单号:       COSU123456789                       │  │
│  │  提单类型:     正本提单 (Original B/L)             │  │
│  │  签发日期:     2025-02-13                          │  │
│  │  份数:         3份正本                             │  │
│  │                                                     │  │
│  │  📄 BL_COSU123456789.pdf                          │  │
│  │  [📥 下载] [👁️ 预览] [📧 发送给客户]              │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  📸 装柜照片                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  🖼️ [空柜检查]  🖼️ [装柜中]  🖼️ [装柜完成]       │  │
│  │  🖼️ [封柜]     🖼️ [铅封]    🖼️ [运往码头]       │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
│  🔍 物流追踪                                              │
│  ┌───────────────────────────────────────────────────┐  │
│  │  追踪号: COSU123456789                             │  │
│  │  [🔗 船公司官网追踪] [刷新状态]                    │  │
│  │                                                     │  │
│  │  2025-02-11  ✅ 装柜完成                           │  │
│  │  2025-02-12  ✅ 到达码头                           │  │
│  │  2025-02-12  ✅ 装船完成                           │  │
│  │  2025-02-12  🚢 船舶离港                           │  │
│  │  2025-02-25  🚢 途经新加坡                         │  │
│  │  2025-03-15  ⏳ 预计到达汉堡港                     │  │
│  └───────────────────────────────────────────────────┘  │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

---

## 5. 关键操作流程

### 5.1 记录报关信息

```
[文档管理Tab] → [已发货阶段] → [上传报关单]
    ↓
弹出"报关信息"表单
    ↓
填写：
- 报关单号
- 报关日期
- 报关海关
- 报关行名称
- 上传报关单PDF
    ↓
保存后：
- 文档保存到 customs/ 目录
- 创建 customs_clearance 记录
- 订单状态可推进
```

### 5.2 记录发货信息

```
[新增] 物流信息Tab → [创建物流记录]
    ↓
弹出"发货信息"表单
    ↓
填写：
- 运输方式（海运/空运）
- 货代公司
- 订舱号
- 船名/航次或航班号
- 集装箱信息（海运）
- 起运港/目的港
- 预计离港/到港日期
- 上传提单
- 上传装柜照片
    ↓
保存后：
- 创建 shipments 记录
- 文档保存到 logistics/ 目录
- 自动通知客户
- 提供追踪链接
```

---

## 6. 自动化建议

### 6.1 财务自动化
- ✅ 收款核实后自动更新订单金额
- ✅ 全款收齐后自动提示完成订单
- ✅ 定期发送应收款提醒
- ✅ 自动生成财务报表

### 6.2 报关自动化
- ⏳ 报关单据自动填充（从订单数据）
- ⏳ 海关状态API对接
- ⏳ 放行后自动通知

### 6.3 物流自动化
- ⏳ 船公司API对接，自动追踪
- ⏳ 到港自动通知客户
- ⏳ 提单电子化

---

这套方案覆盖了外贸订单的完整流程，从财务管理到报关发货，确保每个环节都有据可查！
