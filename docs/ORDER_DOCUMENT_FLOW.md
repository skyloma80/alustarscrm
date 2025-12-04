# 订单文档驱动流程设计

## 核心理念

订单状态不是简单的手动更新，而是由**关键文档的上传**来驱动。每个状态都有对应的必需文档，只有上传相关文档后才能推进到下一状态。

---

## 订单状态与文档映射表

| 订单状态 | 状态码 | 必需文档 | 推荐文档（可选） | 网盘路径 |
|---------|--------|---------|----------------|---------|
| **草稿** | `draft` | - | - | - |
| **已确认** | `confirmed` | • 形式发票 (Proforma Invoice/PI) ⭐<br>• 客户PO (Customer PO) ⭐<br>• 预付款凭证 (Deposit Receipt) ⭐ | • 合同 (Contract)<br>• 客户邮件确认 | `客户/项目/orders/ORD-XXX/01-confirmation/`<br>`客户/项目/orders/ORD-XXX/payments/` |
| **生产中** | `in_production` | • 采购订单 (Purchase Order/PO) ⭐ | • 生产计划 (Production Plan)<br>• 原材料清单<br>• 生产进度报告<br>• 进度款凭证 (Progress Payment) | `客户/项目/orders/ORD-XXX/02-production/`<br>`客户/项目/orders/ORD-XXX/purchase-orders/`<br>`客户/项目/orders/ORD-XXX/payments/` |
| **待发货** | `ready_to_ship` | • 质检报告 (QC Report) ⭐ | • 成品照片<br>• 客户验货报告<br>• 包装清单 | `客户/项目/orders/ORD-XXX/03-qc/` |
| **已发货** | `shipped` | • 商业发票 (Commercial Invoice) ⭐<br>• 装箱单 (Packing List) ⭐<br>• 提单 (B/L / AWB) ⭐<br>• 报关单 (Customs Declaration) ⭐ | • 原产地证 (C/O)<br>• 保险单 (Insurance)<br>• 熏蒸证书<br>• 质检证书<br>• 报关委托书 | `客户/项目/orders/ORD-XXX/04-shipping/`<br>`客户/项目/orders/ORD-XXX/04-shipping/customs/`<br>`客户/项目/orders/ORD-XXX/04-shipping/logistics/` |
| **已交付** | `delivered` | • 客户签收单 (POD) ⭐ | • 到货照片<br>• 客户验收报告<br>• 尾款凭证 (Final Payment) | `客户/项目/orders/ORD-XXX/05-delivery/`<br>`客户/项目/orders/ORD-XXX/payments/` |
| **已完成** | `completed` | • 全款收齐凭证 (Full Payment Receipt) ⭐ | • 结算单<br>• 客户反馈<br>• 售后记录 | `客户/项目/orders/ORD-XXX/06-completed/`<br>`客户/项目/orders/ORD-XXX/payments/` |

**说明**：
- ⭐ 标记为**强制必需文档**，未上传时需要填写跳过原因
- 其他为**推荐文档**，可灵活上传

---

## 数据库设计

### 1. 扩展 `orders` 表

```sql
-- 添加文档状态跟踪字段
ALTER TABLE orders ADD COLUMN required_documents JSONB DEFAULT '{
  "customer_po": {"uploaded": false, "file_id": null, "uploaded_at": null},
  "contract": {"uploaded": false, "file_id": null, "uploaded_at": null},
  "production_plan": {"uploaded": false, "file_id": null, "uploaded_at": null},
  "qc_report": {"uploaded": false, "file_id": null, "uploaded_at": null},
  "commercial_invoice": {"uploaded": false, "file_id": null, "uploaded_at": null},
  "packing_list": {"uploaded": false, "file_id": null, "uploaded_at": null},
  "bill_of_lading": {"uploaded": false, "file_id": null, "uploaded_at": null},
  "proof_of_delivery": {"uploaded": false, "file_id": null, "uploaded_at": null},
  "payment_receipt": {"uploaded": false, "file_id": null, "uploaded_at": null}
}';

-- 添加状态变更日志
ALTER TABLE orders ADD COLUMN status_history JSONB DEFAULT '[]';
```

### 2. 订单收付款记录表

```sql
CREATE TABLE order_payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  
  -- 收款信息
  payment_type TEXT NOT NULL, -- deposit(定金), progress(进度款), final(尾款), full(全款)
  payment_method TEXT NOT NULL, -- T/T, L/C, PayPal, Western_Union, Cash
  amount NUMERIC(15,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  
  -- 银行信息
  bank_transaction_id TEXT, -- 银行流水号
  receiving_bank TEXT, -- 收款银行
  payment_date DATE NOT NULL,
  
  -- 凭证文档
  receipt_files JSONB DEFAULT '[]', -- 存储文件ID数组
  -- 示例: ["file-123", "file-456"]
  
  -- 状态和审核
  verification_status TEXT DEFAULT 'pending', -- pending(待核实), verified(已核实), rejected(已拒绝)
  verified_by UUID,
  verified_at TIMESTAMP,
  
  -- 备注和元数据
  notes TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT order_payments_amount_check CHECK (amount > 0),
  CONSTRAINT order_payments_payment_type_check CHECK (
    payment_type IN ('deposit', 'progress', 'final', 'full')
  ),
  CONSTRAINT order_payments_verification_status_check CHECK (
    verification_status IN ('pending', 'verified', 'rejected')
  )
);

-- 索引
CREATE INDEX idx_order_payments_order_id ON order_payments(order_id);
CREATE INDEX idx_order_payments_payment_date ON order_payments(payment_date DESC);
CREATE INDEX idx_order_payments_verification_status ON order_payments(verification_status);

-- 触发器：更新订单已付金额
CREATE OR REPLACE FUNCTION update_order_paid_amount()
RETURNS TRIGGER AS $$
BEGIN
  -- 只计算已核实的收款
  UPDATE orders
  SET 
    paid_amount = (
      SELECT COALESCE(SUM(amount), 0)
      FROM order_payments
      WHERE order_id = NEW.order_id
      AND verification_status = 'verified'
    ),
    updated_at = NOW()
  WHERE id = NEW.order_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_paid_amount
AFTER INSERT OR UPDATE OF verification_status ON order_payments
FOR EACH ROW
EXECUTE FUNCTION update_order_paid_amount();
```

### 3. 订单文档配置表（可选）

```sql
CREATE TABLE order_document_requirements (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_status TEXT NOT NULL, -- confirmed, in_production, etc.
  document_type TEXT NOT NULL, -- customer_po, contract, etc.
  document_name TEXT NOT NULL, -- "客户采购订单"
  is_required BOOLEAN DEFAULT true,
  allow_multiple BOOLEAN DEFAULT false,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 插入默认配置
INSERT INTO order_document_requirements (order_status, document_type, document_name, is_required, allow_multiple) VALUES
-- 已确认状态
('confirmed', 'proforma_invoice', '形式发票 (Proforma Invoice/PI)', true, false),
('confirmed', 'customer_po', '客户采购订单 (Customer PO)', true, false),
('confirmed', 'deposit_receipt', '预付款凭证 (Deposit Receipt)', true, true),
('confirmed', 'contract', '销售合同 (Contract)', false, false),
('confirmed', 'customer_email', '客户邮件确认', false, true),

-- 生产中状态
('in_production', 'purchase_order', '采购订单 (Purchase Order/PO)', true, true),
('in_production', 'production_plan', '生产计划 (Production Plan)', false, false),
('in_production', 'material_list', '原材料清单', false, false),
('in_production', 'production_progress', '生产进度报告', false, true),
('in_production', 'progress_payment', '进度款凭证 (Progress Payment)', false, true),

-- 待发货状态
('ready_to_ship', 'qc_report', '质检报告 (QC Report)', true),
('ready_to_ship', 'product_photos', '成品照片 (Product Photos)', false),
('ready_to_ship', 'customer_inspection', '客户验货报告', false),

-- 已发货状态（报关和物流）
('shipped', 'commercial_invoice', '商业发票 (Commercial Invoice)', true, false),
('shipped', 'packing_list', '装箱单 (Packing List)', true, false),
('shipped', 'customs_declaration', '报关单 (Customs Declaration)', true, false),
('shipped', 'bill_of_lading', '提单 (B/L / AWB)', true, false),
('shipped', 'certificate_of_origin', '原产地证 (C/O)', false, false),
('shipped', 'insurance_policy', '保险单 (Insurance Policy)', false, false),
('shipped', 'fumigation_certificate', '熏蒸证书 (Fumigation Certificate)', false, false),
('shipped', 'quality_certificate', '质检证书 (Quality Certificate)', false, false),
('shipped', 'customs_agency_letter', '报关委托书 (Customs Agency Letter)', false, false),
('shipped', 'booking_confirmation', '订舱确认 (Booking Confirmation)', false, false),
('shipped', 'container_loading_photos', '装柜照片 (Container Photos)', false, true),

-- 已交付状态
('delivered', 'proof_of_delivery', '签收单 (POD)', true),
('delivered', 'delivery_photos', '到货照片', false),
('delivered', 'final_payment', '尾款凭证 (Final Payment)', false),

-- 已完成状态
('completed', 'full_payment_receipt', '全款收齐凭证 (Full Payment Receipt)', true),
('completed', 'settlement', '结算单', false),
('completed', 'customer_feedback', '客户反馈', false);
```

---

## 业务逻辑

### 状态推进规则

```javascript
// 状态推进前置条件检查
const canAdvanceToStatus = (order, targetStatus) => {
  const requirements = {
    'confirmed': ['customer_po', 'contract'],
    'in_production': ['production_plan'],
    'ready_to_ship': ['qc_report'],
    'shipped': ['commercial_invoice', 'packing_list', 'bill_of_lading'],
    'delivered': ['proof_of_delivery'],
    'completed': ['payment_receipt']
  }
  
  const requiredDocs = requirements[targetStatus] || []
  const uploadedDocs = order.required_documents
  
  return requiredDocs.every(doc => uploadedDocs[doc]?.uploaded === true)
}

// 文件上传后自动检查是否可以推进状态
const onDocumentUpload = async (orderId, documentType, fileId) => {
  // 1. 更新文档状态
  await updateOrderDocument(orderId, documentType, fileId)
  
  // 2. 检查是否满足下一状态的条件
  const order = await getOrder(orderId)
  const nextStatus = getNextStatus(order.status)
  
  if (canAdvanceToStatus(order, nextStatus)) {
    // 3. 提示用户可以推进状态
    await notifyUser({
      message: `订单 ${order.order_number} 已满足"${nextStatus}"状态的文档要求，是否推进？`,
      orderId: orderId,
      suggestedStatus: nextStatus
    })
  }
}
```

---

## 异常处理机制

### 1. 强制推进（Override）

**场景**：紧急情况下需要跳过文档要求

```javascript
// 强制推进API
// PUT /api/orders/[id]/force-advance
{
  target_status: 'shipped',
  override_reason: '客户紧急要求，文档后补',
  override_by: 'user-123',
  missing_documents: ['commercial_invoice'], // 记录缺失的文档
  follow_up_required: true // 需要后续补充
}

// 数据库记录
{
  order_id: 'order-123',
  action: 'force_advance',
  from_status: 'ready_to_ship',
  to_status: 'shipped',
  override_reason: '客户紧急要求，文档后补',
  missing_documents: ['commercial_invoice'],
  override_by: 'user-123',
  override_at: '2025-01-10T15:30:00Z',
  follow_up_required: true
}
```

**权限控制**：
- 普通用户：❌ 无权强制推进
- 经理级别：✅ 可以强制推进，但需填写原因
- 管理员：✅ 可以强制推进

### 2. 状态回退（Rollback）

**场景**：发现问题需要退回上一状态

```javascript
// 状态回退API
// PUT /api/orders/[id]/rollback
{
  target_status: 'in_production', // 回退到的目标状态
  rollback_reason: '质检不合格，需要返工',
  action_required: '重新生产并提交质检报告'
}

// UI确认对话框
<Dialog>
  ⚠️ 确认回退订单状态？
  
  当前状态: 已发货 (shipped)
  回退到: 生产中 (in_production)
  
  原因: 质检不合格，需要返工
  
  [取消] [确认回退]
</Dialog>
```

**限制规则**：
- 只能回退到上一个或上两个状态
- 不能从"已完成"回退到其他状态
- 回退需要填写原因和后续行动计划

### 3. 跳过状态（Skip）

**场景**：某些状态在特定订单中不适用

```javascript
// 跳过状态API
// PUT /api/orders/[id]/skip-status
{
  skipped_status: 'ready_to_ship', // 要跳过的状态
  direct_to_status: 'shipped', // 直接到哪个状态
  skip_reason: '客户自提，无需QC',
  approved_by: 'manager-456'
}

// 数据库标记
orders.skipped_statuses = ['ready_to_ship']
```

**典型场景**：
- 客户自提货物 → 跳过"待发货"状态
- 紧急小订单 → 跳过"生产中"状态
- 样品订单 → 跳过部分流程

### 4. 文档补传（Retroactive Upload）

**场景**：状态已推进，但需要补充之前的文档

```javascript
// 补传文档
<DocumentChecklist>
  {/* 已完成的状态，但文档缺失 */}
  <StatusSection status="confirmed" completed={true}>
    <Document 
      name="客户采购订单" 
      uploaded={true}
    />
    <Document 
      name="销售合同" 
      uploaded={false}
      status="missing"
      onUpload={() => handleRetroactiveUpload('contract')}
    />
    <Badge color="orange">⚠️ 文档缺失，需补传</Badge>
  </StatusSection>
</DocumentChecklist>

// 补传时记录
{
  document_type: 'contract',
  uploaded_at: '2025-01-15',
  is_retroactive: true,
  original_status: 'confirmed',
  current_status: 'shipped',
  delay_reason: '客户延迟提供'
}
```

### 5. 文档过期/替换

**场景**：文档需要更新版本

```javascript
// 替换文档
// POST /api/orders/[id]/documents/replace
{
  old_file_id: 'file-123',
  new_file_id: 'file-456',
  document_type: 'commercial_invoice',
  replace_reason: '客户要求修改金额'
}

// 版本历史
documents_history = [
  {
    version: 1,
    file_id: 'file-123',
    uploaded_at: '2025-01-01',
    replaced_at: '2025-01-05'
  },
  {
    version: 2,
    file_id: 'file-456',
    uploaded_at: '2025-01-05',
    is_current: true
  }
]
```

### 6. 异常预警

**自动检测异常情况**：

```javascript
// 异常检测规则
const detectAnomalies = (order) => {
  const warnings = []
  
  // 1. 状态停留时间过长
  if (order.status === 'in_production' && daysSince(order.status_changed_at) > 30) {
    warnings.push({
      type: 'status_stuck',
      message: '订单在"生产中"状态已超过30天',
      severity: 'high'
    })
  }
  
  // 2. 关键文档缺失
  if (order.status === 'shipped' && !order.required_documents.bill_of_lading.uploaded) {
    warnings.push({
      type: 'critical_document_missing',
      message: '已发货但提单未上传',
      severity: 'critical'
    })
  }
  
  // 3. 交货日期临近但状态滞后
  if (daysUntil(order.expected_delivery_date) < 7 && order.status !== 'shipped') {
    warnings.push({
      type: 'delivery_risk',
      message: '距离交货日期不足7天，但订单尚未发货',
      severity: 'high'
    })
  }
  
  // 4. 文档长期缺失
  const missingDocs = getMissingDocuments(order)
  if (missingDocs.length > 0 && daysSince(order.status_changed_at) > 14) {
    warnings.push({
      type: 'documents_overdue',
      message: `有${missingDocs.length}个文档已延期14天未上传`,
      severity: 'medium',
      documents: missingDocs
    })
  }
  
  return warnings
}

// UI显示
<OrderDetailPage>
  {warnings.length > 0 && (
    <Alert severity={getHighestSeverity(warnings)}>
      ⚠️ 订单异常提醒
      <ul>
        {warnings.map(w => <li>{w.message}</li>)}
      </ul>
      <Button>立即处理</Button>
    </Alert>
  )}
</OrderDetailPage>
```

### 7. 灵活配置

**管理员可配置规则**：

```typescript
// 订单类型配置
interface OrderTypeConfig {
  order_type: string // 'standard', 'sample', 'urgent'
  required_statuses: string[] // 必须经过的状态
  optional_statuses: string[] // 可跳过的状态
  required_documents: {
    [status: string]: string[] // 每个状态的必需文档
  }
}

// 示例配置
const orderTypeConfigs = {
  standard: {
    required_statuses: ['confirmed', 'in_production', 'ready_to_ship', 'shipped', 'delivered'],
    optional_statuses: [],
    required_documents: {
      confirmed: ['customer_po'],
      ready_to_ship: ['qc_report'],
      shipped: ['commercial_invoice', 'packing_list', 'bill_of_lading'],
      delivered: ['proof_of_delivery'],
      completed: ['payment_receipt']
    }
  },
  sample: {
    required_statuses: ['confirmed', 'shipped'],
    optional_statuses: ['in_production', 'ready_to_ship'], // 可跳过
    required_documents: {
      confirmed: ['customer_po'],
      shipped: ['tracking_number'] // 简化文档要求
    }
  },
  urgent: {
    required_statuses: ['confirmed', 'shipped', 'delivered'],
    optional_statuses: ['in_production', 'ready_to_ship'],
    required_documents: {
      confirmed: ['customer_po'],
      shipped: ['bill_of_lading'],
      delivered: ['proof_of_delivery']
    }
  }
}
```

### 8. 审批流程（可选）

**重要操作需要审批**：

```javascript
// 需要审批的操作
const requiresApproval = (action, order) => {
  // 强制推进需要经理审批
  if (action === 'force_advance') return true
  
  // 状态回退需要审批
  if (action === 'rollback') return true
  
  // 大额订单（>$50k）状态变更需要审批
  if (order.total_amount > 50000 && action === 'advance_status') return true
  
  return false
}

// 审批工作流
{
  approval_id: 'approval-123',
  order_id: 'order-123',
  action: 'force_advance',
  requested_by: 'user-123',
  requested_at: '2025-01-10',
  status: 'pending', // pending, approved, rejected
  approver: 'manager-456',
  approval_notes: '同意强制推进，客户紧急需求'
}
```

---

## UI 设计

### 订单详情页 - 文档检查清单

```tsx
// 订单详情页新增"文档清单"Tab
<Tabs>
  <Tab label="概览" />
  <Tab label="产品明细" />
  <Tab label="文档清单" /> {/* 新增 */}
  <Tab label="活动日志" />
</Tabs>

// 文档清单内容
<DocumentChecklist>
  {/* 当前状态 */}
  <StatusSection status="confirmed" current={true}>
    <Document 
      name="客户采购订单 (Customer PO)" 
      required={true}
      uploaded={true}
      file_id="file-123"
      uploaded_at="2025-01-01"
    />
    <Document 
      name="销售合同 (Contract)" 
      required={true}
      uploaded={false}
      onUpload={() => handleUpload('contract')}
    />
  </StatusSection>
  
  {/* 下一状态（灰色显示，未解锁） */}
  <StatusSection status="in_production" locked={true}>
    <Document 
      name="生产计划 (Production Plan)" 
      required={true}
      uploaded={false}
      disabled={true}
    />
  </StatusSection>
</DocumentChecklist>

// 状态推进按钮
{canAdvanceToNextStatus && (
  <Button onClick={handleAdvanceStatus}>
    ✅ 文档齐全，推进到"生产中"
  </Button>
)}
```

---

## API 设计

### 1. 上传订单文档

```typescript
// POST /api/orders/[id]/documents
{
  document_type: 'customer_po',
  file_id: 'file-123', // 已上传到网盘的文件ID
  notes: '客户2025年度采购订单'
}

// 响应
{
  success: true,
  order: {
    id: 'order-123',
    required_documents: {
      customer_po: {
        uploaded: true,
        file_id: 'file-123',
        uploaded_at: '2025-01-01T10:00:00Z'
      }
    }
  },
  can_advance: true, // 是否可以推进到下一状态
  next_status: 'in_production',
  missing_documents: [] // 还缺少的文档
}
```

### 2. 检查状态推进条件

```typescript
// GET /api/orders/[id]/check-advance?target_status=in_production
{
  can_advance: false,
  current_status: 'confirmed',
  target_status: 'in_production',
  missing_documents: [
    {
      type: 'production_plan',
      name: '生产计划',
      is_required: true
    }
  ],
  uploaded_documents: [
    {
      type: 'customer_po',
      name: '客户采购订单',
      file_id: 'file-123',
      uploaded_at: '2025-01-01'
    }
  ]
}
```

### 3. 推进订单状态

```typescript
// PUT /api/orders/[id]/advance-status
{
  target_status: 'in_production',
  notes: '生产计划已确认，开始生产'
}

// 响应
{
  success: true,
  order: {
    id: 'order-123',
    status: 'in_production',
    previous_status: 'confirmed',
    status_changed_at: '2025-01-02T09:00:00Z'
  }
}
```

---

## 网盘文件路径规则

### 路径生成逻辑

```javascript
const generateOrderDocumentPath = (order, documentType) => {
  const customer = order.customer_short_name || order.customer_name
  const project = order.project_name
  const orderNumber = order.order_number
  
  // 状态阶段映射
  const statusFolders = {
    'confirmed': '01-confirmation',
    'in_production': '02-production',
    'ready_to_ship': '03-qc',
    'shipped': '04-shipping',
    'delivered': '05-delivery',
    'completed': '06-completed'
  }
  
  const folder = statusFolders[order.status]
  
  return `${customer}/${project}/orders/${orderNumber}/${folder}/`
}

// 示例路径
// ABC公司/2025年度项目/orders/ORD-2025-00001/01-confirmation/Customer_PO_20250101.pdf
// ABC公司/2025年度项目/orders/ORD-2025-00001/04-shipping/Commercial_Invoice.pdf
```

---

## 实施步骤

### Phase 1: 基础文档管理（2天）
1. ✅ 扩展 `orders` 表添加 `required_documents` 字段
2. ✅ 创建订单文档上传 API
3. ✅ 订单详情页添加"文档清单"Tab
4. ✅ 实现文档上传到指定网盘路径

### Phase 2: 状态推进逻辑（1天）
1. ✅ 实现状态推进条件检查
2. ✅ 实现状态推进 API
3. ✅ UI 显示"可推进"提示

### Phase 3: 自动化优化（1天）
1. ✅ 文档上传后自动检查状态
2. ✅ 状态变更通知
3. ✅ 缺失文档提醒

---

## 优势

1. **流程可视化** - 清晰看到每个状态需要什么文档
2. **强制合规** - 必须上传文档才能推进状态
3. **文档完整** - 所有订单文档集中管理
4. **追溯完整** - 记录每个文档的上传时间和操作人
5. **自动化** - 文档齐全后自动提示推进

---

## 示例流程

```
1. 订单创建 (draft)
   ↓
2. 上传客户PO和合同
   → 系统提示：✅ 文档齐全，可推进到"已确认"
   ↓
3. 推进到"已确认" (confirmed)
   ↓
4. 上传生产计划
   → 系统提示：✅ 文档齐全，可推进到"生产中"
   ↓
5. 推进到"生产中" (in_production)
   ↓
6. 上传质检报告
   → 系统提示：✅ 文档齐全，可推进到"待发货"
   ↓
... 以此类推
```

这个方案比复杂的里程碑系统更实用、更易于实施和维护！

---

## 异常处理完整流程总结

### 场景矩阵

| 异常场景 | 解决方案 | 操作方式 | 权限要求 |
|---------|---------|---------|---------|
| **紧急发货，文档未齐** | 强制推进 + 标记待补 | Override按钮 + 填写原因 | 经理+ |
| **质检不合格** | 状态回退 | Rollback按钮 | 所有用户 |
| **样品订单简化流程** | 跳过状态 | Skip按钮 + 选择跳过原因 | 经理+ |
| **文档延迟提供** | 允许状态推进 + 后续补传 | 正常推进 + 标记缺失 | 所有用户 |
| **发票金额修改** | 文档替换 + 版本管理 | Upload New Version | 所有用户 |
| **订单长期停滞** | 自动预警 + 提醒处理 | 系统自动检测 | - |
| **大额订单变更** | 审批流程 | 提交审批申请 | 经理审批 |
| **客户自提货物** | 配置订单类型 | 创建时选择类型 | 所有用户 |

### 实施优先级

**P0（第一阶段）**：
1. ✅ 基础文档管理（必需/可选标识）
2. ✅ 灵活推进（允许缺失可选文档）
3. ✅ 文档补传功能

**P1（第二阶段）**：
4. 强制推进（Override）
5. 状态回退（Rollback）
6. 异常预警

**P2（第三阶段）**：
7. 跳过状态（Skip）
8. 订单类型配置
9. 审批流程

### 关键设计原则

1. **灵活性优先**
   - 生产相关文档都是可选的
   - 只在关键节点（确认、发货、交付、完成）强制要求文档

2. **可追溯性**
   - 所有异常操作都记录原因和操作人
   - 保留完整的状态变更历史

3. **渐进式实施**
   - 先实现基础功能，再逐步添加高级特性
   - 避免过度设计

4. **用户友好**
   - 提供清晰的提示和指引
   - 异常操作有确认对话框
   - 自动预警但不强制阻止

这套方案既保证了流程规范，又提供了足够的灵活性处理各种异常情况！
