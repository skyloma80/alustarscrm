# Incoterm费用明细组件使用指南

## 🎯 功能特性

### 1. 动态费用项
根据选择的Incoterm（国际贸易术语）自动显示相应的物流和贸易费用输入项：

**注意**：产品成本在产品明细表格中管理，不在Incoterm费用中录入。

- **EXW（工厂交货）**：工厂装载费（可选）
- **FOB（离岸价）**：国内运输、报关、装船费、文件费
- **CIF（成本+保险+运费）**：FOB费用 + 海运费 + 保险费
- **DDP（完税后交货）**：国内费用 + 国际费用 + 目的地费用（关税、清关、运输）

### 2. 分类显示
费用项按类别分组：
- 🟢 **国内费用**：国内运输、报关、装船等
- 🟣 **国际费用**：海运、空运、保险
- 🟠 **目的地费用**：关税、进口清关、目的地运输
- ⚪ **可选费用**：文件费等其他费用

### 3. 自动计算
- 实时计算总费用
- 支持多种货币
- 显示必填项标识

## 📦 集成到报价单编辑页面

### 步骤1：导入组件
```typescript
import { IncotermCostBreakdown } from "@/components/quotation/incoterm-cost-breakdown"
```

### 步骤2：添加状态管理
```typescript
const [incoterm, setIncoterm] = useState("FOB")
const [costBreakdown, setCostBreakdown] = useState<Record<string, number>>({})
```

### 步骤3：在页面中使用
```tsx
<IncotermCostBreakdown
  incoterm={incoterm}
  currency={currency}
  costBreakdown={costBreakdown}
  onIncotermChange={setIncoterm}
  onCostChange={setCostBreakdown}
  disabled={loading}
/>
```

### 步骤4：保存到数据库
```typescript
const handleSave = async () => {
  const { error } = await supabase
    .from("quotations")
    .update({
      incoterm: incoterm,
      cost_breakdown: costBreakdown,
      // 计算总金额
      total_amount: Object.values(costBreakdown).reduce((sum, v) => sum + v, 0)
    })
    .eq("id", quotationId)
}
```

### 步骤5：加载数据
```typescript
const loadQuotation = async () => {
  const { data } = await supabase
    .from("quotations")
    .select("*")
    .eq("id", quotationId)
    .single()
  
  setIncoterm(data.incoterm || "FOB")
  setCostBreakdown(data.cost_breakdown || {})
}
```

## 🗄️ 数据结构

### quotations表
```sql
-- 新增字段
incoterm TEXT DEFAULT 'FOB'
cost_breakdown JSONB DEFAULT '{}'
```

### cost_breakdown示例
```json
{
  "domestic_freight": 200.00,
  "customs_clearance": 150.00,
  "loading_charges": 100.00,
  "ocean_freight": 800.00,
  "insurance": 120.00
}
```

## 💡 使用场景

### 场景1：FOB报价（最常见）
```
产品小计: $10,000 (在产品明细中计算)
─────────────────
FOB附加费用:
  国内运输: $200
  出口报关: $150
  装船费: $100
  ─────────────
  小计: $450
─────────────────
FOB总价: $10,450
```

### 场景2：CIF报价
```
产品小计: $10,000 (在产品明细中计算)
─────────────────
CIF附加费用:
  国内运输: $200
  出口报关: $150
  装船费: $100
  国际海运: $800
  保险费: $120
  ─────────────
  小计: $1,370
─────────────────
CIF总价: $11,370
```

### 场景3：DDP报价（卖方最大责任）
```
产品小计: $10,000 (在产品明细中计算)
─────────────────
DDP附加费用:
  国内运输: $200
  出口报关: $150
  国际海运: $800
  保险费: $120
  进口关税: $1,137 (10%)
  进口增值税: $2,501 (20%)
  进口清关: $200
  目的地运输: $300
  ─────────────
  小计: $5,508
─────────────────
DDP总价: $15,508
```

## 🎨 UI特点

1. **响应式设计**：2列网格布局（移动端单列）
2. **分类显示**：按费用类别分组，带颜色标签
3. **必填标识**：必填项带红色星号
4. **货币符号**：根据报价货币动态显示
5. **实时总计**：右上角显示总费用
6. **费用说明**：底部显示Incoterm说明

## ⚙️ 配置选项

### Props
| 属性 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `incoterm` | string | ✅ | 当前Incoterm |
| `currency` | string | ✅ | 货币代码 |
| `costBreakdown` | object | ✅ | 费用明细对象 |
| `onIncotermChange` | function | ✅ | Incoterm变更回调 |
| `onCostChange` | function | ✅ | 费用变更回调 |
| `disabled` | boolean | ❌ | 是否禁用 |

## 🔧 自定义费用项

如需修改费用项模板，编辑数据库：
```sql
UPDATE incoterm_cost_templates
SET cost_items = '{...}'
WHERE incoterm_code = 'FOB'
```

## ⚠️ 注意事项

1. **数据库迁移**：首先运行`16_add_cost_breakdown_to_quotations.sql`
2. **模板数据**：确保`incoterm_cost_templates`表有数据
3. **费用计算**：组件只负责输入和显示，实际价格计算在业务逻辑中处理
4. **货币一致性**：所有费用项使用同一货币

## 📚 Incoterms 2020参考

- **EXW**：Ex Works（工厂交货）
- **FOB**：Free On Board（船上交货）
- **CFR**：Cost and Freight（成本加运费）
- **CIF**：Cost, Insurance and Freight（成本、保险费加运费）
- **CIP**：Carriage and Insurance Paid to（运费和保险费付至）
- **DAP**：Delivered at Place（目的地交货）
- **DDP**：Delivered Duty Paid（完税后交货）
