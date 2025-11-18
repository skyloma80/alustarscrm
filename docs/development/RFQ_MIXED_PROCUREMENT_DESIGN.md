# RFQ混合采购设计方案

> **创建时间**: 2024-11-19  
> **版本**: v1.0  
> **重要性**: 🔴 核心业务功能

---

## 🎯 核心概念：混合采购

### 什么是混合采购？

在RFQ比价分析后，**针对每个产品**选择最优供应商，而不是选择单一供应商的所有产品。

### 业务场景

```
RFQ-2024-001 询价
├─ 产品A: 伺服电机
├─ 产品B: 控制器  
└─ 产品C: 电缆

收到3家供应商报价：

供应商A报价:
├─ 产品A: $480/台 ✅ 最低
├─ 产品B: $850/台
└─ 产品C: $30/米

供应商B报价:
├─ 产品A: $500/台
├─ 产品B: $780/台 ✅ 最低
└─ 产品C: $35/米

供应商C报价:
├─ 产品A: $520/台
├─ 产品B: $800/台
└─ 产品C: $25/米 ✅ 最低

AI推荐混合采购方案：
├─ 产品A → 选择供应商A ($480) 节省$20
├─ 产品B → 选择供应商B ($780) 节省$70
└─ 产品C → 选择供应商C ($25)  节省$5
总计节省: $95
```

---

## 📊 数据库设计

### 1. 核心表：rfq_product_selections

记录每个产品选择的供应商：

```sql
CREATE TABLE rfq_product_selections (
    id TEXT PRIMARY KEY,
    rfq_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    
    -- 选中的供应商和报价项
    selected_quotation_id TEXT NOT NULL,      -- 整个报价单ID
    selected_quotation_item_id TEXT NOT NULL, -- 具体报价项ID
    selected_supplier_id TEXT NOT NULL,       -- 供应商ID
    
    -- 成本
    unit_price DECIMAL(15,2) NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- 选择原因
    selection_reason TEXT,  -- 'best_price', 'best_quality', 'ai_recommended'
    selection_notes TEXT,
    
    -- 唯一约束：一个RFQ中，一个产品只能选一个供应商
    UNIQUE(rfq_id, product_id)
);
```

### 2. 自动同步到项目产品库

触发器自动更新 `products_projects`:

```sql
-- 触发器
CREATE TRIGGER trigger_sync_cost_from_selection
    AFTER INSERT OR UPDATE ON rfq_product_selections
    FOR EACH ROW
    EXECUTE FUNCTION sync_cost_from_rfq_selection();

-- 同步结果
products_projects:
├─ product_id = 'A'
│  ├─ selected_supplier_id = '供应商A'
│  ├─ estimated_cost = $480
│  └─ cost_notes = '从RFQ-2024-001选择供应商A的报价'
│
├─ product_id = 'B'
│  ├─ selected_supplier_id = '供应商B'
│  ├─ estimated_cost = $780
│  └─ cost_notes = '从RFQ-2024-001选择供应商B的报价'
│
└─ product_id = 'C'
   ├─ selected_supplier_id = '供应商C'
   ├─ estimated_cost = $25
   └─ cost_notes = '从RFQ-2024-001选择供应商C的报价'
```

---

## 🔧 API设计

### API 1: 保存产品供应商选择

**路径**: `POST /api/rfqs/[id]/save-selections`

**请求体**:
```typescript
{
  selections: [
    {
      product_id: "prod_001",
      quotation_id: "quote_A_001",
      quotation_item_id: "quote_item_A_001",
      supplier_id: "supplier_A",
      unit_price: 480,
      currency: "USD",
      selection_reason: "best_price",
      selection_notes: "价格最低，节省$20"
    },
    {
      product_id: "prod_002",
      quotation_id: "quote_B_001",
      quotation_item_id: "quote_item_B_001",
      supplier_id: "supplier_B",
      unit_price: 780,
      currency: "USD",
      selection_reason: "best_price",
      selection_notes: "价格最低，节省$70"
    }
  ]
}
```

**实现**:
```typescript
// app/api/rfqs/[id]/save-selections/route.ts
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { id: rfqId } = await params;
  const { selections } = await request.json();
  const supabase = createClient();
  
  // 获取当前用户
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  // 批量插入/更新选择记录
  const records = selections.map(sel => ({
    rfq_id: rfqId,
    product_id: sel.product_id,
    selected_quotation_id: sel.quotation_id,
    selected_quotation_item_id: sel.quotation_item_id,
    selected_supplier_id: sel.supplier_id,
    unit_price: sel.unit_price,
    currency: sel.currency,
    selection_reason: sel.selection_reason,
    selection_notes: sel.selection_notes,
    selected_by: user.id
  }));
  
  // 使用upsert批量保存
  const { data, error } = await supabase
    .from('rfq_product_selections')
    .upsert(records, {
      onConflict: 'rfq_id,product_id',
      ignoreDuplicates: false
    })
    .select();
  
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  
  // 触发器会自动同步到products_projects
  
  return NextResponse.json({
    success: true,
    message: '产品供应商选择已保存',
    data
  });
}
```

### API 2: 获取已保存的选择

**路径**: `GET /api/rfqs/[id]/selections`

**响应**:
```typescript
{
  rfq_id: "rfq_001",
  selections: [
    {
      product_id: "prod_001",
      product_name: "伺服电机",
      selected_supplier_id: "supplier_A",
      selected_supplier_name: "供应商A",
      unit_price: 480,
      selection_reason: "best_price",
      selected_at: "2024-11-19T00:00:00Z"
    },
    // ...
  ]
}
```

---

## 🎨 前端UI设计

### RFQ比价页面增强

**现有功能**:
- ✅ 多家供应商报价对比表格
- ✅ AI智能分析推荐
- ✅ 生成采购计划（用于对客户报价）

**需要新增**:

#### 1. 产品级别的供应商选择

```tsx
// 比价表格增强
<ComparisonTable>
  <thead>
    <tr>
      <th>产品</th>
      <th>供应商A</th>
      <th>供应商B</th>
      <th>供应商C</th>
      <th>选择</th> {/* 新增列 */}
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>产品A: 伺服电机</td>
      <td className="bg-green-50">$480 ✅ 最低</td>
      <td>$500</td>
      <td>$520</td>
      <td>
        <Select value="supplier_A" onChange={handleSelect}>
          <option value="supplier_A">供应商A ($480)</option>
          <option value="supplier_B">供应商B ($500)</option>
          <option value="supplier_C">供应商C ($520)</option>
        </Select>
      </td>
    </tr>
    <tr>
      <td>产品B: 控制器</td>
      <td>$850</td>
      <td className="bg-green-50">$780 ✅ 最低</td>
      <td>$800</td>
      <td>
        <Select value="supplier_B">
          <option value="supplier_A">供应商A ($850)</option>
          <option value="supplier_B">供应商B ($780)</option>
          <option value="supplier_C">供应商C ($800)</option>
        </Select>
      </td>
    </tr>
  </tbody>
</ComparisonTable>
```

#### 2. AI推荐快捷应用

```tsx
<AIRecommendationPanel>
  <Card>
    <CardHeader>
      <CardTitle>AI推荐混合采购方案</CardTitle>
    </CardHeader>
    <CardContent>
      <ul>
        <li>产品A → 供应商A ($480) 节省$20</li>
        <li>产品B → 供应商B ($780) 节省$70</li>
        <li>产品C → 供应商C ($25) 节省$5</li>
      </ul>
      <div className="mt-4">
        <p>总计节省: <strong>$95</strong></p>
        <Button onClick={applyAIRecommendation}>
          应用AI推荐方案
        </Button>
      </div>
    </CardContent>
  </Card>
</AIRecommendationPanel>
```

#### 3. 选择摘要和确认

```tsx
<SelectionSummary>
  <h3>已选择的供应商</h3>
  <Table>
    <thead>
      <tr>
        <th>产品</th>
        <th>供应商</th>
        <th>单价</th>
        <th>原因</th>
      </tr>
    </thead>
    <tbody>
      {selections.map(sel => (
        <tr key={sel.product_id}>
          <td>{sel.product_name}</td>
          <td>{sel.supplier_name}</td>
          <td>${sel.unit_price}</td>
          <td>
            <Badge>{sel.selection_reason}</Badge>
          </td>
        </tr>
      ))}
    </tbody>
  </Table>
  
  <div className="flex gap-4 mt-4">
    <Button onClick={saveSelections}>
      保存选择
    </Button>
    <Button onClick={generatePurchasePlan} variant="success">
      生成采购计划
    </Button>
  </div>
</SelectionSummary>
```

**注意**: 
- 这里生成的是**采购计划**，不是采购订单
- 采购订单(PO)是在客户接受报价**之后**才创建

---

## 🔄 完整工作流程

### 步骤1: RFQ比价分析

```tsx
// /app/rfqs/[id]/comparison/page.tsx
async function handleAIAnalyze() {
  const analysis = await fetch(`/api/rfqs/${rfqId}/analyze-quotations`);
  // AI返回推荐的混合采购方案
  setAIRecommendation(analysis.recommendations);
}
```

### 步骤2: 应用AI推荐（或手动选择）

```tsx
function applyAIRecommendation() {
  // 将AI推荐的选择填入表单
  const selections = aiRecommendation.map(rec => ({
    product_id: rec.product_id,
    quotation_id: rec.best_quotation_id,
    quotation_item_id: rec.best_quotation_item_id,
    supplier_id: rec.best_supplier_id,
    unit_price: rec.best_price,
    selection_reason: 'ai_recommended'
  }));
  
  setSelectedSuppliers(selections);
}
```

### 步骤3: 保存选择

```tsx
async function saveSelections() {
  const response = await fetch(`/api/rfqs/${rfqId}/save-selections`, {
    method: 'POST',
    body: JSON.stringify({ selections: selectedSuppliers })
  });
  
  if (response.ok) {
    toast.success('供应商选择已保存');
    // 触发器自动同步到products_projects
  }
}
```

### 步骤4: 生成采购计划

```tsx
async function generatePurchasePlan() {
  // 按供应商分组，生成采购计划
  const response = await fetch(`/api/rfqs/${rfqId}/generate-purchase-plan`, {
    method: 'POST'
  });
  
  // 基于rfq_product_selections生成采购计划
  // 用于后续对客户报价
  // 注意：采购订单(PO)是在客户接受报价后才创建
}
```

### 步骤5: 报价页面自动获取成本

```tsx
// /app/quotations/new/page.tsx
async function loadProductCosts(projectId: string) {
  const { data } = await supabase
    .from('products_projects')
    .select(`
      product_id,
      estimated_cost,
      cost_source,
      selected_supplier_id,
      suppliers (name),
      cost_notes
    `)
    .eq('project_id', projectId);
  
  // 显示：
  // 产品A: $480 (来自供应商A - RFQ-2024-001)
  // 产品B: $780 (来自供应商B - RFQ-2024-001)
  // 产品C: $25  (来自供应商C - RFQ-2024-001)
}
```

---

## 💡 关键要点

### 1. 粒度到产品级别

```
❌ 错误: 选择供应商A的整个报价单
✅ 正确: 产品A选供应商A，产品B选供应商B
```

### 2. 唯一约束

```sql
UNIQUE(rfq_id, product_id)
```
确保一个RFQ中，每个产品只能选择一个供应商。

### 3. 自动同步

`rfq_product_selections` → 触发器 → `products_projects`

不需要手动同步，保存选择后自动更新项目产品库。

### 4. 支持重新选择

```sql
-- upsert操作支持覆盖已有选择
.upsert(records, { onConflict: 'rfq_id,product_id' })
```

---

## 📋 实施检查清单

### 数据库
- [x] 创建 `rfq_product_selections` 表
- [x] 创建触发器 `sync_cost_from_rfq_selection`
- [x] 扩展 `products_projects` 表字段

### 后端API
- [ ] `POST /api/rfqs/[id]/save-selections`
- [ ] `GET /api/rfqs/[id]/selections`
- [ ] 修改 `generate-purchase-orders` 使用新的选择逻辑

### 前端UI
- [ ] 比价表格添加"选择"列
- [ ] AI推荐"应用方案"按钮
- [ ] 选择摘要组件
- [ ] 报价页面显示成本来源

---

**文档版本**: v1.0  
**创建时间**: 2024-11-19  
**相关文档**: [成本流修正说明](./QUOTATION_COST_SOURCE_CORRECTION.md)
