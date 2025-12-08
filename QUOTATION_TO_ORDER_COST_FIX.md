# 报价单转订单费用信息丢失问题修复

## 问题描述
报价单转换为订单时，**Incoterm** 和 **Cost Breakdown（费用明细）** 信息丢失。

## 根本原因
1. **订单表缺少字段**：`orders` 表没有 `cost_breakdown`、`total_weight`、`total_volume` 字段
2. **转换逻辑不完整**：报价单转订单的 API 没有复制这些字段
3. **前端显示缺失**：订单详情页没有显示 `cost_breakdown` 费用明细

## 解决方案

### 1. 数据库迁移（新增字段）

**文件**: `supabase/migrations/52_add_cost_breakdown_to_orders.sql`

添加字段：
- `cost_breakdown` JSONB - 费用明细（与报价单格式一致）
- `total_weight` NUMERIC - 总重量（千克）
- `total_volume` NUMERIC - 总体积（立方米）

```sql
ALTER TABLE "public"."orders"
ADD COLUMN IF NOT EXISTS "cost_breakdown" JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS "total_weight" NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS "total_volume" NUMERIC(10,2);
```

### 2. API 修改（复制费用数据）

**文件**: `app/api/quotations/[id]/convert-to-order/route.ts`

修改内容：
```typescript
// 创建订单时添加这些字段
{
  incoterm: quotation.incoterm || 'FOB',
  cost_breakdown: quotation.cost_breakdown || {},      // ✅ 新增
  total_weight: quotation.total_weight || null,        // ✅ 新增
  total_volume: quotation.total_volume || null,        // ✅ 新增
  port_of_loading: quotation.port_of_loading || null,
  port_of_destination: quotation.port_of_destination || null,
  // ... 其他字段
}
```

### 3. 前端显示（订单详情页）

**文件**: `app/orders/[id]/page.tsx`

修改内容：

#### 3.1 费用汇总显示（产品明细下方）
优先使用 `cost_breakdown`，如果没有则使用 `cost_allocations`：

```typescript
{(() => {
  const costBreakdown = order.cost_breakdown || {}
  let totalTradeTermsCost = 0
  
  if (Object.keys(costBreakdown).length > 0) {
    // 从 cost_breakdown JSONB 计算
    totalTradeTermsCost = Object.values(costBreakdown).reduce<number>(
      (sum, val) => sum + (parseFloat(String(val)) || 0), 
      0
    )
  } else if (costAllocations.length > 0) {
    // 从 cost_allocations 表计算（向后兼容）
    totalTradeTermsCost = costAllocations.reduce(...)
  }
  
  // 显示费用行
})()}
```

#### 3.2 费用明细表格
新增"贸易条款费用明细"section，支持两种数据源：

```typescript
// 优先显示 cost_breakdown（从报价单继承）
if (hasCostBreakdown) {
  // 映射费用项中文名称
  const costMapping = {
    product_cost: '产品成本',
    domestic_freight: '国内运输',
    customs_clearance: '出口报关',
    ocean_freight: '国际海运',
    insurance: '保险费',
    // ... 更多费用项
  }
  
  // 显示费用表格
}
```

## 数据流

```
报价单 (Quotations)
├─ cost_breakdown: { product_cost: 1000, domestic_freight: 50, ... }
├─ incoterm: "FOB"
├─ total_weight: 500
├─ total_volume: 2.5
│
↓ 转换为订单 (Convert to Order)
│
订单 (Orders)
├─ cost_breakdown: { product_cost: 1000, domestic_freight: 50, ... }  ✅ 已复制
├─ incoterm: "FOB"                                                    ✅ 已复制
├─ total_weight: 500                                                   ✅ 已复制
├─ total_volume: 2.5                                                   ✅ 已复制
│
↓ 显示在订单详情页
│
订单详情页
├─ 贸易条款信息：Incoterm, 装货港, 目的港                              ✅ 显示
├─ 贸易条款费用汇总：总计 $XXX                                        ✅ 显示
└─ 贸易条款费用明细表格：各项费用列表                                  ✅ 显示
```

## 费用数据来源优先级

订单详情页显示费用时的判断逻辑：

1. **优先级1**：`cost_breakdown` JSONB 字段
   - 来源：从报价单继承
   - 优势：简单、直观、完整
   - 用途：报价单转订单场景

2. **优先级2**：`order_cost_allocations` 表
   - 来源：成本分配计算
   - 优势：详细、可追溯到具体产品
   - 用途：手动创建订单或复杂成本分析

## 支持的费用项

### EXW（工厂交货）
- product_cost - 产品成本
- factory_loading - 工厂装载费

### FOB（离岸价）
- product_cost - 产品成本
- domestic_freight - 国内运输
- customs_clearance - 出口报关
- loading_charges - 装船费
- document_fee - 文件费

### CIF（成本+保险费+运费）
- product_cost - 产品成本
- domestic_freight - 国内运输
- customs_clearance - 出口报关
- loading_charges - 装船费
- ocean_freight - 国际海运
- insurance - 保险费

### DDP（完税后交货）
- product_cost - 产品成本
- domestic_freight - 国内运输
- customs_clearance_export - 出口报关
- ocean_freight - 国际运输
- insurance - 保险费
- import_duty - 进口关税
- import_vat - 进口增值税
- customs_clearance_import - 进口清关
- destination_freight - 目的地运输

## 测试步骤

### 1. 运行数据库迁移
```bash
supabase migration up
```

### 2. 测试报价单转订单
1. 创建报价单，填写完整的 Incoterm 和费用明细
2. 保存报价单
3. 点击"转销售订单"
4. 进入订单详情页，验证：
   - ✅ Incoterm 显示正确
   - ✅ 费用汇总显示正确
   - ✅ 费用明细表格显示正确
   - ✅ 所有费用项都被正确复制

### 3. 测试向后兼容性
对于没有 `cost_breakdown` 的旧订单：
- ✅ 应该从 `cost_allocations` 表读取并显示费用
- ✅ 不应该报错或显示空白

## 影响范围

### 修改的文件
1. `supabase/migrations/52_add_cost_breakdown_to_orders.sql` - 数据库迁移
2. `app/api/quotations/[id]/convert-to-order/route.ts` - API 逻辑
3. `app/orders/[id]/page.tsx` - 前端显示

### 不影响的功能
- ✅ 现有订单数据（向后兼容）
- ✅ 手动创建订单流程
- ✅ 订单编辑功能
- ✅ 其他订单管理功能

## 注意事项

1. **数据迁移**：需要运行迁移脚本添加新字段
2. **向后兼容**：旧订单没有 `cost_breakdown`，会优雅降级到使用 `cost_allocations`
3. **数据一致性**：确保报价单的 `cost_breakdown` 数据完整且准确
4. **费用映射**：中文费用名称在前端定义，需保持与 Incoterm 模板一致

## 验证清单

- [x] 数据库迁移文件创建
- [x] API 逻辑修改
- [x] 前端显示修改
- [x] TypeScript 类型错误修复
- [ ] 数据库迁移执行
- [ ] 端到端测试
- [ ] 用户验收测试

## 相关文档

- `supabase/migrations/16_add_cost_breakdown_to_quotations.sql` - 报价单费用明细表结构
- `components/quotation/incoterm-cost-breakdown-v2.tsx` - 费用编辑组件
- `lib/config/incoterm-cost-items.ts` - Incoterm 费用项配置
