# 采购订单方案选择功能

## 📋 概述

在AI分析完成后，用户可以选择采用哪种采购方案来生成采购订单：
1. **组合采购方案**（推荐）：按AI推荐从多个供应商采购各自最优价格的产品
2. **单一供应商方案**：从单个供应商采购全部产品，简化管理流程

## 🎯 功能特点

### 方案对比展示

#### 组合采购方案
- **优势**：成本最优，可节省资金
- **显示信息**：
  - 供应商数量
  - 总成本（最优价格）
  - 节省金额和百分比
- **适用场景**：追求最低成本，可接受多供应商管理

#### 单一供应商方案
- **优势**：管理简单，物流统一
- **显示信息**：
  - 可选供应商列表
  - 每个供应商的总价
- **适用场景**：简化采购流程，降低管理复杂度

## 🛠️ 技术实现

### 前端实现

#### 文件位置
`/app/rfqs/[id]/comparison/page.tsx`

#### 新增State
```typescript
const [selectedPlanType, setSelectedPlanType] = useState<'mixed' | 'single' | null>(null);
const [selectedSingleSupplier, setSelectedSingleSupplier] = useState<string | null>(null);
```

#### UI组件结构
```tsx
{showAnalysis && aiAnalysis && (
  <Card>
    {/* AI分析结果展示 */}
    
    {/* 方案选择区域 */}
    <div className="border-t pt-6">
      <h3>选择采购方案</h3>
      
      {/* 组合采购方案卡片 */}
      <div onClick={() => setSelectedPlanType('mixed')}>
        - 显示供应商数量
        - 显示总成本
        - 显示节省金额
      </div>
      
      {/* 单一供应商方案卡片 */}
      <div onClick={() => setSelectedPlanType('single')}>
        {/* 选中后展开供应商列表 */}
        {selectedPlanType === 'single' && (
          <供应商选择列表>
        )}
      </div>
    </div>
  </Card>
)}
```

#### 生成订单逻辑
```typescript
const handleCreatePurchaseOrder = async () => {
  // 1. 验证用户是否选择了方案
  if (!selectedPlanType) {
    alert('请先选择采购方案');
    return;
  }
  
  // 2. 单一供应商方案需验证是否选择了供应商
  if (selectedPlanType === 'single' && !selectedSingleSupplier) {
    alert('请选择要采购的供应商');
    return;
  }
  
  // 3. 调用API生成订单
  const res = await fetch('/api/rfqs/[id]/generate-purchase-orders', {
    method: 'POST',
    body: JSON.stringify({
      aiAnalysis,
      planType: selectedPlanType,
      singleSupplierId: selectedSingleSupplier,
    }),
  });
};
```

### 后端实现

#### 文件位置
`/app/api/rfqs/[id]/generate-purchase-orders/route.ts`

#### API参数
```typescript
{
  aiAnalysis: object,        // AI分析结果
  planType: 'mixed' | 'single',  // 方案类型（默认mixed）
  singleSupplierId?: string  // 单一供应商方案时的供应商ID
}
```

#### 处理逻辑
```typescript
// 根据方案类型准备供应商产品映射
if (planType === 'single') {
  // 单一供应商方案
  // 1. 验证singleSupplierId参数
  // 2. 从该供应商的quotation获取所有产品
  // 3. 使用报价中的价格和数量
  
  const supplierRecord = rfq.rfq_supplier_records.find(
    r => r.supplier_id === singleSupplierId
  );
  
  const products = supplierRecord.quotation.items.map(item => ({
    product_name: item.product_name,
    unit_price: item.unit_price,
    quantity: item.quantity,
    unit: item.unit,
    sku: item.sku,
  }));
  
  supplierProductsMap.set(singleSupplierId, products);
  
} else {
  // 组合采购方案（原有逻辑）
  // 1. 遍历AI推荐的每个产品
  // 2. 按best_supplier_id分组
  // 3. 使用AI推荐的价格
  
  for (const recommendation of aiAnalysis.item_recommendations) {
    const supplierId = recommendation.best_supplier_id;
    
    supplierProductsMap.get(supplierId).push({
      product_name: recommendation.item_name,
      unit_price: recommendation.unit_price,
      ...
    });
  }
}
```

#### 订单备注
```typescript
notes: planType === 'single'
  ? `由RFQ ${rfq.rfq_number} 自动生成
  
采购方案：单一供应商方案
供应商：${supplier.name}

采购所有RFQ中的产品。`
  : `由RFQ ${rfq.rfq_number} 的AI分析结果自动生成

采购方案：组合采购方案（最优成本）
${AI推荐的产品和理由列表}`
```

## 📊 数据流

```
1. 用户点击"AI智能分析"
   ↓
2. 显示AI分析结果
   ↓
3. 显示方案选择区域
   ├─ 组合采购方案（带成本分析）
   └─ 单一供应商方案（可展开选择供应商）
   ↓
4. 用户选择方案
   ├─ 选择"组合采购"：直接可生成
   └─ 选择"单一供应商"：需进一步选择具体供应商
   ↓
5. 点击"生成采购订单"
   ↓
6. 前端验证选择是否完整
   ↓
7. 发送请求到后端API
   {
     aiAnalysis,
     planType: 'mixed' | 'single',
     singleSupplierId: string?
   }
   ↓
8. 后端根据方案类型处理
   ├─ mixed：按AI推荐分组产品
   └─ single：从指定供应商的quotation获取产品
   ↓
9. 生成采购订单（Draft状态）
   ↓
10. 返回结果并跳转到采购订单列表
```

## 🎨 UI/UX设计

### 方案选择卡片
- **Radio单选样式**：圆形选择器 + 高亮边框
- **响应式布局**：移动端垂直排列，桌面端左右并列
- **交互反馈**：
  - hover时边框变色
  - 选中时边框加粗、背景色变化
  - 显示选中状态的圆点

### 组合采购方案卡片
- **推荐标签**：绿色"最优成本"Badge
- **成本对比**：
  - 供应商数量
  - 推荐方案总价（绿色加粗）
  - 节省金额和百分比（绿色）

### 单一供应商方案卡片
- **供应商列表**：
  - 选中方案后展开
  - 每个供应商一行，显示名称和总价
  - 可点击选择具体供应商
  - 选中的供应商高亮显示

### 生成按钮
- **禁用状态**：未选择方案时置灰
- **加载状态**：生成中显示loading动画
- **确认对话框**：
  - 组合方案：显示供应商数量
  - 单一方案：显示供应商名称

## ⚠️ 边界情况处理

### 前端验证
1. **未选择方案**：提示"请先选择采购方案"
2. **单一方案未选供应商**：提示"请选择要采购的供应商"
3. **无AI分析结果**：按钮禁用，提示先进行AI分析

### 后端验证
1. **planType='single'但未提供singleSupplierId**：返回400错误
2. **指定的供应商没有报价**：返回404错误
3. **供应商报价数据不完整**：跳过该供应商，记录日志

## 🔧 配置项

### 默认方案
- 系统默认为 `planType='mixed'`（向后兼容）
- 新UI强制用户主动选择方案

### 供应商筛选
- 只显示有完整报价的供应商
- 报价包含所有RFQ请求的产品

## 📝 使用示例

### 场景1：追求最低成本
```
1. 用户查看AI分析结果
2. 发现组合采购可节省15%成本
3. 选择"组合采购方案"
4. 点击"生成采购订单"
5. 系统生成3个采购订单（3个供应商）
```

### 场景2：简化管理流程
```
1. 用户查看AI分析结果
2. 考虑到管理成本，决定从单一供应商采购
3. 选择"单一供应商方案"
4. 展开供应商列表，选择价格第二低但交货期最短的供应商
5. 点击"生成采购订单"
6. 系统生成1个采购订单
```

## 🚀 未来优化方向

1. **方案对比表格**：并排展示两种方案的详细对比
2. **成本模拟**：预览每个供应商的订单明细和成本
3. **自定义组合**：允许用户手动调整产品分配给哪个供应商
4. **历史方案**：记录用户偏好，智能推荐方案
5. **风险评分**：评估每种方案的供应链风险

## 🔗 相关文件

- 前端页面：`/app/rfqs/[id]/comparison/page.tsx`
- 后端API：`/app/api/rfqs/[id]/generate-purchase-orders/route.ts`
- 类型定义：`/lib/types/rfq.ts`
- AI分析API：`/app/api/rfqs/[id]/analyze-quotations/route.ts`
