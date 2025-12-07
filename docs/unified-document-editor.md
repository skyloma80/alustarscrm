# 统一文档编辑器组件使用指南

## 📋 概述

`UnifiedDocumentEditor` 是一个通用的商业文档编辑器组件，支持**报价单**、**订单**和**PI（形式发票）**三种模式。它提供了统一的UI界面和交互逻辑，只需通过配置即可适应不同的业务场景。

## 🎯 组件特点

### 核心功能
- ✅ 统一的产品明细表格（内嵌编辑）
- ✅ IncotermCostBreakdownV2 贸易条款费用组件
- ✅ 港口选择（中国港口 + 国际港口）
- ✅ 重量体积自动/手动计算
- ✅ 多货币支持（6种货币 + 自动汇率转换）
- ✅ 产品选择对话框
- ✅ 条款模板导入
- ✅ 完全响应式设计

### 三种模式差异

| 功能 | 报价单 (quotation) | 订单 (order) | PI (proforma_invoice) |
|------|-------------------|-------------|----------------------|
| **显示成本价** | ✅ | ❌ | ❌ |
| **显示利润率** | ✅ | ❌ | ❌ |
| **编辑价格** | ✅ | ✅ | ❌ (只读) |
| **有效期** | ✅ | ❌ | ❌ |
| **贸易条款编辑** | ✅ | ✅ | ✅ (可配置) |
| **只读模式** | ❌ | ❌ | ✅ (可配置) |

## 📦 接口定义

### 配置接口 (DocumentEditorConfig)

```typescript
interface DocumentEditorConfig {
  mode: 'quotation' | 'order' | 'proforma_invoice'  // 模式
  showCostPrice?: boolean                             // 显示成本价
  showProfitMargin?: boolean                          // 显示利润率
  allowEditPrice?: boolean                            // 允许编辑价格
  showValidUntil?: boolean                            // 显示有效期
  showOrderStatus?: boolean                           // 显示订单状态
  allowEditIncoterm?: boolean                         // 允许编辑贸易条款
  readonly?: boolean                                  // 只读模式
  title?: string                                      // 页面标题
}
```

### 数据接口 (DocumentEditorData)

```typescript
interface DocumentEditorData {
  documentNumber?: string           // 文档编号
  projectId?: string               // 项目ID
  customerId?: string              // 客户ID
  customerName?: string            // 客户名称
  validUntil?: string             // 有效期
  items: DocumentItem[]           // 产品明细
  notes?: string                  // 备注
  terms?: string                  // 条款
  currency?: string               // 货币
  exchangeRate?: number           // 汇率
  incoterm?: string              // 贸易条款
  costBreakdown?: Record<string, number>  // 费用明细
  portOfLoading?: string         // 起运港
  portOfDestination?: string     // 目的港
  manualWeight?: number | null   // 手动重量
  manualVolume?: number | null   // 手动体积
  orderDate?: string             // 订单日期
  expectedDeliveryDate?: string  // 预计交货日期
  status?: string                // 状态
}
```

## 🚀 使用示例

### 1. 新建报价单

```tsx
// app/quotations/new/page.tsx
import { UnifiedDocumentEditor } from "@/components/document/unified-document-editor"

export default function NewQuotationPage() {
  const handleSave = async (data: DocumentEditorData) => {
    // 保存报价单逻辑
    await fetch('/api/quotations', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1>创建报价单</h1>
        <UnifiedDocumentEditor
          config={{
            mode: 'quotation',
            showCostPrice: true,          // 显示成本价
            showProfitMargin: true,       // 显示利润率
            allowEditPrice: true,         // 可编辑价格
            showValidUntil: true,         // 显示有效期
            allowEditIncoterm: true,      // 可编辑贸易条款
          }}
          onSave={handleSave}
          onCancel={() => router.back()}
        />
      </div>
    </MainLayout>
  )
}
```

### 2. 新建订单

```tsx
// app/orders/new/page.tsx
import { UnifiedDocumentEditor } from "@/components/document/unified-document-editor"

export default function NewOrderPage() {
  const handleSave = async (data: DocumentEditorData) => {
    // 保存订单逻辑
    await fetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        status: 'draft',
        order_date: data.orderDate,
        expected_delivery_date: data.expectedDeliveryDate,
      })
    })
  }

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1>创建销售订单</h1>
        <UnifiedDocumentEditor
          config={{
            mode: 'order',
            showCostPrice: false,         // 不显示成本价
            showProfitMargin: false,      // 不显示利润率
            allowEditPrice: true,         // 可编辑价格
            showOrderStatus: true,        // 显示订单状态
            allowEditIncoterm: true,      // 可编辑贸易条款
          }}
          onSave={handleSave}
          onCancel={() => router.back()}
        />
      </div>
    </MainLayout>
  )
}
```

### 3. 新建PI（从订单加载）

```tsx
// app/invoices/new/page.tsx
import { UnifiedDocumentEditor } from "@/components/document/unified-document-editor"

export default function NewPIPage() {
  const [orderData, setOrderData] = useState<DocumentEditorData | null>(null)

  // 从订单加载数据
  useEffect(() => {
    const orderId = searchParams.get('order_id')
    if (orderId) {
      loadOrderData(orderId)
    }
  }, [])

  const handleSave = async (data: DocumentEditorData) => {
    // 保存PI逻辑
    await fetch('/api/invoices', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        invoice_type: 'proforma',
      })
    })
  }

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1>创建形式发票</h1>
        <UnifiedDocumentEditor
          config={{
            mode: 'proforma_invoice',
            showCostPrice: false,         // 不显示成本价
            allowEditPrice: false,        // 价格只读（从订单加载）
            allowEditIncoterm: false,     // 贸易条款只读
          }}
          initialData={orderData}         // 从订单加载数据
          onSave={handleSave}
          onCancel={() => router.back()}
        />
      </div>
    </MainLayout>
  )
}
```

### 4. 编辑报价单（现有功能迁移）

```tsx
// app/quotations/[id]/edit/page.tsx
import { UnifiedDocumentEditor } from "@/components/document/unified-document-editor"

export default function EditQuotationPage() {
  const [quotation, setQuotation] = useState<DocumentEditorData | null>(null)

  useEffect(() => {
    loadQuotation()
  }, [])

  const handleSave = async (data: DocumentEditorData) => {
    await fetch(`/api/quotations/${params.id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  }

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1>编辑报价单 #{quotation?.documentNumber}</h1>
        <UnifiedDocumentEditor
          config={{
            mode: 'quotation',
            showCostPrice: true,
            showProfitMargin: true,
            allowEditPrice: true,
            showValidUntil: true,
            allowEditIncoterm: true,
          }}
          initialData={quotation}
          onSave={handleSave}
          onCancel={() => router.back()}
        />
      </div>
    </MainLayout>
  )
}
```

## 🔧 高级配置

### 只读模式（用于预览）

```tsx
<UnifiedDocumentEditor
  config={{
    mode: 'proforma_invoice',
    readonly: true,  // 完全只读
  }}
  initialData={data}
  onSave={() => {}}  // 只读模式不需要保存
  onCancel={() => router.back()}
/>
```

### 自定义配置（混合场景）

```tsx
<UnifiedDocumentEditor
  config={{
    mode: 'order',
    showCostPrice: true,          // 订单也显示成本（内部使用）
    allowEditPrice: true,         // 可调整价格
    allowEditIncoterm: true,      // 可编辑贸易条款
  }}
  initialData={data}
  onSave={handleSave}
  onCancel={onCancel}
/>
```

## 📊 数据流转

```
RFQ (rfq_items)
  ↓
报价单 (quotation_items) - 使用 UnifiedDocumentEditor
  ↓
订单 (order_items) - 使用 UnifiedDocumentEditor
  ↓
PI (invoices) - 使用 UnifiedDocumentEditor
  ↓
PDF文档
```

## ⚡ 性能优化

1. **懒加载港口数据**：港口列表在组件挂载时异步加载
2. **防抖输入**：数量和价格输入使用 onBlur 格式化
3. **条件渲染**：成本价列仅在需要时显示
4. **记忆化计算**：重量体积自动计算结果缓存

## 🎨 样式定制

组件使用 Tailwind CSS 和 shadcn/ui 组件库，完全支持主题定制：

```tsx
// 自定义主题变量
:root {
  --primary: ...
  --muted: ...
}
```

## 📝 TODO（可选扩展）

- [ ] 添加草稿自动保存功能
- [ ] 支持产品图片预览
- [ ] 添加批量操作（批量删除、批量调价）
- [ ] 导出Excel功能
- [ ] 打印友好视图
- [ ] 移动端优化

## 🐛 注意事项

1. **product_id 可选**：产品可以没有 product_id，使用 SKU 关联
2. **汇率转换**：切换货币时自动转换所有价格
3. **重量体积**：支持自动计算或手动输入
4. **港口数据**：需要 `ports` 表数据支持
5. **权限控制**：只读模式下所有输入框禁用

## 📚 相关组件

- `ProductSelectDialog` - 产品选择对话框
- `IncotermCostBreakdownV2` - 贸易条款费用组件
- `TermsSelectDialog` - 条款模板选择对话框

## 🔗 API 端点

需要配合以下 API 端点使用：

- `POST /api/quotations` - 创建报价单
- `PUT /api/quotations/[id]` - 更新报价单
- `POST /api/orders` - 创建订单
- `PUT /api/orders/[id]` - 更新订单
- `POST /api/invoices` - 创建PI
- `GET /api/ports` - 获取港口列表

## 💡 最佳实践

1. **数据验证**：在 onSave 中验证必填字段
2. **错误处理**：使用 try-catch 包裹保存逻辑
3. **加载状态**：传递 loading prop 禁用操作
4. **用户提示**：保存成功后显示 toast 提示
5. **返回跳转**：保存后跳转到详情页或列表页
