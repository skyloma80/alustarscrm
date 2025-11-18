# 混合采购支持 - 总结

> **创建时间**: 2024-11-19  
> **关键概念**: 产品级别的供应商选择

---

## 🎯 核心理解

### 什么是混合采购？

在一个RFQ中，**每个产品可以选择不同的供应商**，而不是选择单一供应商的所有产品。

### 为什么需要混合采购？

```
场景：RFQ-2024-001 询价3个产品

供应商A报价：
├─ 产品A: $480 ✅ 最低
├─ 产品B: $850
└─ 产品C: $30

供应商B报价：
├─ 产品A: $500
├─ 产品B: $780 ✅ 最低
└─ 产品C: $35

供应商C报价：
├─ 产品A: $520
├─ 产品B: $800
└─ 产品C: $25 ✅ 最低

如果只选一个供应商：
├─ 选A: $480 + $850 + $30 = $1,360
├─ 选B: $500 + $780 + $35 = $1,315 ← 最低
└─ 选C: $520 + $800 + $25 = $1,345

但如果混合采购（每个产品选最优）：
$480 (A) + $780 (B) + $25 (C) = $1,285 ✅ 节省$30！
```

---

## 📊 核心表结构

### 表1: rfq_product_selections (新增)

**作用**: 记录比价后，用户为每个产品选择的供应商

```sql
CREATE TABLE rfq_product_selections (
    id TEXT PRIMARY KEY,
    rfq_id TEXT NOT NULL,              -- 哪个RFQ
    product_id TEXT NOT NULL,          -- 哪个产品
    
    -- 选中的供应商（产品级别）
    selected_quotation_id TEXT,        -- 报价单ID
    selected_quotation_item_id TEXT,   -- 报价项ID
    selected_supplier_id TEXT,         -- 供应商ID
    
    -- 成本
    unit_price DECIMAL(15,2),
    currency TEXT DEFAULT 'USD',
    
    -- 选择原因
    selection_reason TEXT,  -- 'best_price', 'best_quality', 'ai_recommended'
    selection_notes TEXT,
    
    -- 一个RFQ中，一个产品只能选一个供应商
    UNIQUE(rfq_id, product_id)
);
```

**数据示例**:
```
rfq_id: RFQ-2024-001
├─ product_A → supplier_A, $480, reason: 'best_price'
├─ product_B → supplier_B, $780, reason: 'best_price'
└─ product_C → supplier_C, $25,  reason: 'best_price'
```

### 表2: products_projects (扩展)

**作用**: 存储每个产品最终选定的供应商和成本

```sql
ALTER TABLE products_projects 
ADD COLUMN selected_quotation_item_id TEXT,  -- 产品级别的报价项
ADD COLUMN selected_supplier_id TEXT,        -- 该产品的供应商
ADD COLUMN rfq_id TEXT,
ADD COLUMN estimated_cost DECIMAL(15,2),
ADD COLUMN cost_source TEXT,
ADD COLUMN cost_notes TEXT;
```

**数据示例**:
```
project_id: PRJ-001
├─ product_A: 
│   ├─ selected_supplier_id: supplier_A
│   ├─ estimated_cost: $480
│   └─ cost_notes: '从RFQ-2024-001选择供应商A'
├─ product_B:
│   ├─ selected_supplier_id: supplier_B
│   ├─ estimated_cost: $780
│   └─ cost_notes: '从RFQ-2024-001选择供应商B'
└─ product_C:
    ├─ selected_supplier_id: supplier_C
    ├─ estimated_cost: $25
    └─ cost_notes: '从RFQ-2024-001选择供应商C'
```

---

## 🔄 数据流

```
┌─────────────────────────────────────────┐
│  RFQ比价页面                            │
│  - 用户查看AI推荐的混合采购方案        │
│  - 用户可以调整每个产品的供应商选择    │
│  - 点击"保存选择"                       │
└─────────────────┬───────────────────────┘
                  ↓
    调用 POST /api/rfqs/[id]/save-selections
                  ↓
┌─────────────────────────────────────────┐
│  rfq_product_selections 表              │
│  批量 upsert 产品-供应商选择记录        │
└─────────────────┬───────────────────────┘
                  ↓
        [触发器自动执行]
                  ↓
┌─────────────────────────────────────────┐
│  products_projects 表                   │
│  自动更新每个产品的:                    │
│  - selected_supplier_id                 │
│  - estimated_cost                       │
│  - cost_source = 'rfq_quotation'        │
└─────────────────┬───────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│  报价页面                               │
│  获取混合采购后的产品成本               │
│  - 产品A: $480 (供应商A)                │
│  - 产品B: $780 (供应商B)                │
│  - 产品C: $25  (供应商C)                │
└─────────────────┬───────────────────────┘
                  ↓
         客户接受报价
                  ↓
┌─────────────────────────────────────────┐
│  生成采购订单(PO)                       │
│  按供应商分组:                          │
│  - PO-001 → 供应商A (产品A)             │
│  - PO-002 → 供应商B (产品B)             │
│  - PO-003 → 供应商C (产品C)             │
└─────────────────────────────────────────┘
```

---

## 🎨 UI示例

### RFQ比价页面 - 产品级别选择

```tsx
<ComparisonTable>
  <thead>
    <tr>
      <th>产品</th>
      <th>供应商A</th>
      <th>供应商B</th>
      <th>供应商C</th>
      <th>选择供应商</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>产品A: 伺服电机</td>
      <td className="bg-green-50">$480 ✅</td>
      <td>$500</td>
      <td>$520</td>
      <td>
        <Select value="supplier_A">
          {/* 下拉选择供应商 */}
        </Select>
      </td>
    </tr>
    <tr>
      <td>产品B: 控制器</td>
      <td>$850</td>
      <td className="bg-green-50">$780 ✅</td>
      <td>$800</td>
      <td>
        <Select value="supplier_B">
          {/* 下拉选择供应商 */}
        </Select>
      </td>
    </tr>
    <tr>
      <td>产品C: 电缆</td>
      <td>$30</td>
      <td>$35</td>
      <td className="bg-green-50">$25 ✅</td>
      <td>
        <Select value="supplier_C">
          {/* 下拉选择供应商 */}
        </Select>
      </td>
    </tr>
  </tbody>
</ComparisonTable>

<div className="mt-4">
  <Button onClick={applyAIRecommendation}>
    应用AI推荐（混合采购）
  </Button>
  <Button onClick={saveSelections} variant="primary">
    保存选择
  </Button>
</div>
```

### 报价页面 - 显示成本来源

```tsx
<ProductCostDisplay>
  <Table>
    <thead>
      <tr>
        <th>产品</th>
        <th>成本</th>
        <th>成本来源</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>产品A: 伺服电机</td>
        <td>$480</td>
        <td>
          <Badge>供应商A</Badge>
          <span className="text-sm text-gray-500">
            (RFQ-2024-001)
          </span>
        </td>
      </tr>
      <tr>
        <td>产品B: 控制器</td>
        <td>$780</td>
        <td>
          <Badge>供应商B</Badge>
          <span className="text-sm text-gray-500">
            (RFQ-2024-001)
          </span>
        </td>
      </tr>
    </tbody>
  </Table>
</ProductCostDisplay>
```

---

## 🔑 关键要点

### 1. 粒度到产品级别

```
❌ 错误：选择供应商A的整个报价单
✅ 正确：产品A选供应商A，产品B选供应商B
```

### 2. 唯一约束保证数据一致性

```sql
UNIQUE(rfq_id, product_id)
```
一个RFQ中，每个产品只能选择一个供应商，但不同产品可以选不同供应商。

### 3. 触发器自动同步

保存选择后，触发器自动更新`products_projects`，无需手动同步。

### 4. 支持重新选择

使用`upsert`操作，可以随时修改产品的供应商选择。

### 5. 与现有功能兼容

- ✅ AI比价分析：推荐混合采购方案
- ✅ 生成PO：自动按供应商分组
- ✅ 报价页面：自动获取混合采购后的成本

---

## 📝 实施步骤

### 第1步：数据库 ✅
```bash
# 执行迁移脚本
psql -f supabase/migrations/22_quotation_costing_system.sql
```

包含：
- [x] `rfq_product_selections` 表
- [x] `products_projects` 扩展字段
- [x] 触发器 `sync_cost_from_rfq_selection`

### 第2步：后端API ⏳
- [ ] `POST /api/rfqs/[id]/save-selections` - 保存产品供应商选择
- [ ] `GET /api/rfqs/[id]/selections` - 获取已保存的选择
- [ ] 修改 `generate-purchase-orders` - 使用新的选择逻辑

### 第3步：前端UI ⏳
- [ ] 比价表格添加"选择供应商"列
- [ ] AI推荐"应用混合采购方案"按钮
- [ ] 选择摘要和保存功能
- [ ] 报价页面显示成本来源（供应商名称）

---

## 🔗 相关文档

1. [混合采购详细设计](./RFQ_MIXED_PROCUREMENT_DESIGN.md) - API设计和UI示例
2. [成本流修正说明](./QUOTATION_COST_SOURCE_CORRECTION.md) - 为什么需要从RFQ同步
3. [完整解决方案](./QUOTATION_COMPLETE_SOLUTION.md) - 整体架构
4. [数据库迁移脚本](../../supabase/migrations/22_quotation_costing_system.sql)

---

**文档版本**: v1.0  
**创建时间**: 2024-11-19  
**核心价值**: 支持产品级别的供应商选择，实现最优成本组合
