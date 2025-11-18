# 报价系统：贸易条款费用处理方案

> **创建时间**: 2024-11-18  
> **版本**: v1.0  
> **状态**: 补充设计

---

## 🎯 核心问题

### 1. 贸易条款费用差异
不同的Incoterms有不同的费用构成：

```
FOB (Free On Board) = 产品成本 + 国内运费 + 报关费 + 港杂费
CIF (Cost Insurance Freight) = FOB + 国际运费 + 保险费
EXW (Ex Works) = 产品成本
DDP (Delivered Duty Paid) = CIF + 进口关税 + 目的国清关费 + 目的国运费
```

**问题**：如何将这些费用准确分摊到每个产品的销售价中？

### 2. 成本数据流断裂
```
RFQ询价 → 多家供应商报价(rfq_quotations) [真实成本在这里！]
              ↓
         比价分析 → 产品级别选择最优供应商 [支持混合采购]
              ↓
         ❌ 未同步到项目产品库
              ↓
      报价页面 → [成本缺失，无法准确定价]
              ↓
      客户接受后 → 才创建采购订单(PO)
```

**重要业务场景：混合采购**

```
RFQ-2024-001 询价 (3个产品)
├─ 产品A、B、C

收到3家供应商报价：
├─ 供应商A: 产品A最便宜 ($480) ✅
├─ 供应商B: 产品B最便宜 ($780) ✅
└─ 供应商C: 产品C最便宜 ($25)  ✅

选择结果（混合采购）:
├─ 产品A → 供应商A
├─ 产品B → 供应商B
└─ 产品C → 供应商C
```

**问题**：
1. RFQ供应商报价中已有成本价，但未同步到项目产品库
2. 报价页面无法获取RFQ中**每个产品**选定的供应商成本
3. 需要支持**产品级别**的供应商选择（混合采购）
4. 采购订单(PO)是在客户报价接受**之后**才创建的

### 3. 服务费用询价中断
- 物流费用需要向物流商询价
- 保险费用需要向保险公司询价
- 询价过程可能需要等待1-3天

**问题**：如何在询价过程中断时保存报价草稿？

---

## 🏗️ 解决方案设计

### 方案1: 贸易条款费用计算器

#### 1.1 费用分类定义

```typescript
interface TradeCosts {
  // 基础成本
  product_cost: number;              // 产品采购成本
  
  // 国内费用 (FOB必需)
  domestic_transport: number;        // 国内运费
  customs_clearance: number;         // 报关费
  port_charges: number;              // 港杂费
  inspection_fee: number;            // 商检费
  
  // 国际费用 (CIF额外)
  international_freight: number;     // 国际运费
  insurance: number;                 // 保险费
  
  // 目的国费用 (DDP额外)
  import_duty: number;               // 进口关税
  destination_clearance: number;     // 目的国清关
  destination_transport: number;     // 目的国运费
}

interface CostAllocation {
  incoterm: 'EXW' | 'FOB' | 'CFR' | 'CIF' | 'DDP';
  total_quantity: number;            // 总数量
  total_weight: number;              // 总重量(kg)
  total_volume: number;              // 总体积(m³)
  
  costs: TradeCosts;
  
  // 分摊方式
  allocation_method: 'by_quantity' | 'by_weight' | 'by_volume' | 'by_value';
}
```

#### 1.2 费用分摊计算

```typescript
// 按数量分摊
function allocateByQuantity(item: QuotationItem, allocation: CostAllocation) {
  const ratio = item.quantity / allocation.total_quantity;
  return {
    domestic_cost_per_unit: (
      allocation.costs.domestic_transport +
      allocation.costs.customs_clearance +
      allocation.costs.port_charges
    ) * ratio / item.quantity,
    
    international_cost_per_unit: (
      allocation.costs.international_freight +
      allocation.costs.insurance
    ) * ratio / item.quantity
  };
}

// 按重量分摊
function allocateByWeight(item: QuotationItem, allocation: CostAllocation) {
  const ratio = item.total_weight / allocation.total_weight;
  // ... 类似逻辑
}

// 按价值分摊
function allocateByValue(item: QuotationItem, allocation: CostAllocation) {
  const itemValue = item.quantity * item.product_cost;
  const totalValue = allocation.items.reduce((sum, i) => 
    sum + i.quantity * i.product_cost, 0
  );
  const ratio = itemValue / totalValue;
  // ... 分摊逻辑
}
```

#### 1.3 最终销售价计算

```typescript
function calculateFinalPrice(item: QuotationItem, allocation: CostAllocation) {
  // 1. 产品成本（从采购计划获取）
  const productCost = item.purchase_cost;
  
  // 2. 计算费用分摊
  const allocated = allocateCosts(item, allocation);
  
  // 3. 根据Incoterm确定包含的费用
  let unitCost = productCost;
  
  switch (allocation.incoterm) {
    case 'FOB':
      unitCost += allocated.domestic_cost_per_unit;
      break;
    case 'CIF':
      unitCost += allocated.domestic_cost_per_unit;
      unitCost += allocated.international_cost_per_unit;
      break;
    case 'DDP':
      unitCost += allocated.domestic_cost_per_unit;
      unitCost += allocated.international_cost_per_unit;
      unitCost += allocated.destination_cost_per_unit;
      break;
  }
  
  // 4. 加上目标利润率
  const margin = item.target_margin || 0.25; // 默认25%
  const sellingPrice = unitCost / (1 - margin);
  
  return {
    unit_cost: unitCost,
    selling_price: sellingPrice,
    profit_margin: margin,
    breakdown: allocated
  };
}
```

---

### 方案2: 成本数据流改进

#### 2.1 数据库扩展（支持混合采购）

**核心理念**：产品级别的供应商选择

```sql
-- 1. 项目产品扩展表（存储最终选择结果）
ALTER TABLE products_projects 
ADD COLUMN selected_quotation_item_id TEXT REFERENCES rfq_quotation_items(id),
ADD COLUMN selected_supplier_id TEXT REFERENCES suppliers(id),
ADD COLUMN rfq_id TEXT REFERENCES rfq_records(id),
ADD COLUMN estimated_cost DECIMAL(15,2),          -- 预估采购成本
ADD COLUMN cost_source TEXT CHECK (cost_source IN ('rfq_quotation', 'manual', 'historical')),
ADD COLUMN cost_updated_at TIMESTAMPTZ,
ADD COLUMN cost_currency TEXT DEFAULT 'USD',
ADD COLUMN cost_notes TEXT;                       -- 记录：来自哪个RFQ的哪个供应商

-- 2. RFQ产品供应商选择记录表（新增）
-- 记录用户在比价页面为每个产品选择的供应商
CREATE TABLE rfq_product_selections (
  id TEXT PRIMARY KEY,
  rfq_id TEXT NOT NULL REFERENCES rfq_records(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  
  -- 选中的供应商和报价项（到产品级别）
  selected_quotation_id TEXT NOT NULL,
  selected_quotation_item_id TEXT NOT NULL,
  selected_supplier_id TEXT NOT NULL,
  
  -- 成本
  unit_price DECIMAL(15,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  
  -- 选择原因
  selection_reason TEXT,  -- 'best_price', 'best_quality', 'ai_recommended'
  selection_notes TEXT,
  
  -- 一个RFQ中，一个产品只能选一个供应商
  UNIQUE(rfq_id, product_id)
);

-- 3. 触发器：从产品选择表同步到项目产品库
CREATE OR REPLACE FUNCTION sync_cost_from_rfq_selection()
RETURNS TRIGGER AS $$
BEGIN
  -- 更新项目产品的成本信息
  UPDATE products_projects pp
  SET 
    selected_quotation_item_id = NEW.selected_quotation_item_id,
    selected_supplier_id = NEW.selected_supplier_id,
    rfq_id = NEW.rfq_id,
    estimated_cost = NEW.unit_price,
    cost_source = 'rfq_quotation',
    cost_updated_at = NOW(),
    cost_notes = '从RFQ选择供应商的报价'
  WHERE pp.project_id = (SELECT project_id FROM rfq_records WHERE id = NEW.rfq_id)
    AND pp.product_id = NEW.product_id;
    
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_cost_from_selection
  AFTER INSERT OR UPDATE ON rfq_product_selections
  FOR EACH ROW
  EXECUTE FUNCTION sync_cost_from_rfq_selection();
```

**数据流**:
```
RFQ比价页面
  ↓ 用户为每个产品选择供应商
rfq_product_selections (产品A→供应商A, 产品B→供应商B)
  ↓ 触发器自动同步
products_projects
  ├─ 产品A: estimated_cost = $480, selected_supplier_id = 供应商A
  └─ 产品B: estimated_cost = $780, selected_supplier_id = 供应商B
  ↓
报价页面获取混合采购后的成本
```

#### 2.2 报价页面获取成本

```typescript
// API: /api/quotations/get-product-costs
async function getProductCostsFromRFQ(projectId: string) {
  const { data } = await supabase
    .from('products_projects')
    .select(`
      product_id,
      estimated_cost,
      cost_source,
      cost_currency,
      cost_updated_at,
      selected_rfq_quotation_id,
      cost_notes,
      products (
        sku,
        name,
        weight,
        volume
      )
    `)
    .eq('project_id', projectId)
    .not('estimated_cost', 'is', null);
  
  return data;
}

// 获取RFQ供应商报价详情
async function getRFQQuotationDetails(quotationId: string) {
  const { data } = await supabase
    .from('rfq_quotations')
    .select(`
      *,
      supplier:suppliers(*),
      items:rfq_quotation_items(*)
    `)
    .eq('id', quotationId)
    .single();
  
  return data;
}
```

---

### 方案3: 服务商询价集成

#### 3.1 费用询价状态管理

```sql
-- 报价服务费用询价表
CREATE TABLE quotation_service_inquiries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  quotation_draft_id TEXT NOT NULL,
  
  -- 服务类型
  service_type TEXT NOT NULL CHECK (service_type IN (
    'logistics', 'insurance', 'customs', 'inspection'
  )),
  
  -- 询价信息
  provider_id TEXT REFERENCES logistics_providers(id),
  inquiry_details JSONB NOT NULL,
  
  -- 状态
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending', 'quoted', 'timeout', 'cancelled'
  )),
  
  -- 报价结果
  quoted_amount DECIMAL(15,2),
  quoted_currency TEXT DEFAULT 'USD',
  quote_valid_until TIMESTAMPTZ,
  quote_received_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### 3.2 询价流程

```typescript
// 物流费用询价
interface LogisticsInquiry {
  quotation_draft_id: string;
  origin_port: string;
  destination_port: string;
  shipping_method: 'sea' | 'air' | 'rail';
  total_weight: number;
  total_volume: number;
  cargo_details: string;
}

async function requestLogisticsQuote(inquiry: LogisticsInquiry) {
  // 1. 创建询价记录
  const { data: inquiryRecord } = await supabase
    .from('quotation_service_inquiries')
    .insert({
      quotation_draft_id: inquiry.quotation_draft_id,
      service_type: 'logistics',
      inquiry_details: inquiry,
      status: 'pending'
    })
    .select()
    .single();
  
  // 2. 发送询价邮件/API给物流商
  await sendInquiryToProvider(inquiryRecord);
  
  // 3. 返回询价ID（用于追踪）
  return inquiryRecord.id;
}
```

---

### 方案4: 报价草稿自动保存

#### 4.1 数据库设计

```sql
-- 报价草稿表
CREATE TABLE quotation_drafts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  
  -- 基础信息
  project_id TEXT NOT NULL REFERENCES projects(id),
  customer_id TEXT NOT NULL REFERENCES customers(id),
  created_by UUID NOT NULL REFERENCES auth.users(id),
  
  -- 报价内容（JSON存储）
  draft_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  
  -- 费用分摊配置
  cost_allocation JSONB,
  
  -- 服务询价状态
  pending_inquiries TEXT[] DEFAULT '{}',
  
  -- 状态
  status TEXT DEFAULT 'editing' CHECK (status IN (
    'editing', 'waiting_quotes', 'ready', 'converted'
  )),
  
  -- 转换信息
  converted_to_quotation_id TEXT REFERENCES quotations(id),
  converted_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 自动更新timestamp
CREATE TRIGGER trigger_update_quotation_drafts_updated_at
  BEFORE UPDATE ON quotation_drafts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### 4.2 自动保存机制

```typescript
// 前端：防抖自动保存
function useQuotationDraftAutoSave(draftId: string) {
  const [formData, setFormData] = useState<QuotationDraft>();
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date>();
  
  // 防抖保存（用户停止输入500ms后保存）
  const debouncedSave = useMemo(
    () => debounce(async (data: QuotationDraft) => {
      setSaving(true);
      try {
        await fetch(`/api/quotations/drafts/${draftId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            draft_data: data,
            last_accessed_at: new Date()
          })
        });
        setLastSaved(new Date());
      } catch (error) {
        console.error('保存失败:', error);
      } finally {
        setSaving(false);
      }
    }, 500),
    [draftId]
  );
  
  // 监听表单变化
  useEffect(() => {
    if (formData) {
      debouncedSave(formData);
    }
  }, [formData]);
  
  return { saving, lastSaved, setFormData };
}
```

---

## 📋 完整工作流程

### 流程图

```
[新建报价] 
    ↓
[创建草稿] → 自动保存
    ↓
[选择项目/客户]
    ↓
[获取采购计划成本] ← 从PO同步
    ↓
[添加产品] → 显示确认成本
    ↓
[配置贸易条款] (FOB/CIF/DDP)
    ↓
[向服务商询价] 
    ├→ [物流询价] → pending
    ├→ [保险询价] → pending
    └→ [报关询价] → pending
    ↓
[等待报价] → 状态: waiting_quotes
    ↓        草稿持久化，可随时返回
[收到报价] → 更新费用
    ↓
[计算费用分摊] → 按数量/重量/价值
    ↓
[确定销售价] = 成本 + 分摊费用 + 利润率
    ↓
[AI辅助优化] → 建议调整
    ↓
[保存/发送报价]
```

---

## 🎯 UI设计

### 报价页面新增模块

```typescript
// 1. 成本来源显示
<CostSourceIndicator>
  ✅ 采购成本已确认 (PO-2024-001)
  ⏳ 3个产品成本待确认
</CostSourceIndicator>

// 2. 贸易条款配置器
<TradeTermsConfigurator
  incoterm="CIF"
  origin="Shanghai"
  destination="Los Angeles"
  onRequestQuote={handleServiceInquiry}
/>

// 3. 费用明细表
<CostBreakdown>
  产品成本:    $10,000
  国内运费:    $500    (按重量分摊)
  报关费:      $200    (按数量分摊)
  国际运费:    $1,200  (询价中...)
  保险费:      $150    (已报价)
  ─────────────────────
  总成本:      $12,050
  利润率25%:   $3,012
  建议售价:    $15,062
</CostBreakdown>

// 4. 草稿状态指示
<DraftStatus>
  💾 自动保存于 2分钟前
  ⏳ 等待2个服务商报价
  [继续编辑] [转为正式报价]
</DraftStatus>
```

---

## 📝 实施步骤

1. **数据库迁移**
   - 扩展products_projects表
   - 创建quotation_drafts表
   - 创建quotation_service_inquiries表

2. **成本同步机制**
   - 实现PO确认时自动同步成本
   - API获取项目产品确认成本

3. **费用计算器**
   - 实现不同Incoterm的费用计算
   - 实现多种分摊方式

4. **服务商询价**
   - 集成物流商询价
   - 集成保险询价
   - 状态追踪

5. **草稿自动保存**
   - 防抖保存机制
   - 状态恢复
   - 询价进度追踪

---

**文档版本**: v1.0  
**创建时间**: 2024-11-18
