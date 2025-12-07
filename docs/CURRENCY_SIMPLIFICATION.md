# 货币管理简化方案

## 业务规则

### 固定使用人民币（CNY）的模块
以下模块**不再支持货币选择**，统一使用人民币：

1. **RFQ（询价单）** - 国内供应商采购
2. **采购订单（PO）** - 从RFQ生成的采购订单
3. **产品成本历史** - 内部成本管理

### 可选择货币的模块
以下模块**支持货币选择**，用于对外业务：

1. **报价单（Quotation）** - 对客户报价，使用客户的默认货币
2. **销售订单（Order）** - 从报价单继承货币

## 修改的文件

### 1. RFQ 创建 API
**文件**: `app/api/rfqs/route.ts`

```typescript
// 修改前
currency: body.currency || 'USD'

// 修改后
currency: 'CNY', // 固定使用人民币（国内采购）
```

**修改位置**:
- Line 106: RFQ items currency
- Line 307: RFQ currency
- Line 352: RFQ items currency (保存到数据库时)

### 2. 采购订单生成
**文件**: `app/api/rfqs/[id]/generate-purchase-orders/route.ts`

```typescript
// 修改前
currency: rfq.currency || 'CNY'

// 修改后
currency: 'CNY', // 固定使用人民币（国内采购）
```

**修改位置**:
- Line 194: 采购订单货币
- Line 248: 产品成本历史货币

### 3. 报价单生成
**文件**: `app/api/rfqs/[id]/convert-to-quotation/route.ts`

```typescript
// 修改前
currency: rfq.currency || customerCurrency

// 修改后
currency: customerCurrency, // 使用客户的货币（对外报价）
```

**关键逻辑**:
- 报价单不再继承RFQ的货币（因为RFQ固定是CNY）
- 直接使用客户的默认货币（从 customers 表获取）
- 默认回退值：USD

**修改位置**:
- Line 117: 报价单货币设置

## 数据流

### 国内采购流程（固定CNY）
```
RFQ (CNY)
  ↓
供应商报价
  ↓
AI分析
  ↓
采购订单 (CNY)
  ↓
产品成本历史 (CNY)
```

### 对外销售流程（可选货币）
```
RFQ (CNY) - 内部采购成本
  ↓
报价单 (客户货币，如EUR/USD) - 根据成本+利润率定价
  ↓
销售订单 (继承报价单货币)
  ↓
PI/Invoice (继承订单货币)
```

## 货币转换说明

### 成本定价逻辑
当从 RFQ 转报价单时：

1. **成本来源**: product_cost_history (固定CNY)
2. **定价公式**: 售价 = 成本 × (1 + 利润率)
3. **货币处理**:
   - 如果报价单货币 = CNY：直接使用计算结果
   - 如果报价单货币 ≠ CNY（如EUR/USD）：
     - ⚠️ 系统**不会自动转换货币**
     - 计算出的价格是**数值**（未转换汇率）
     - 需要用户在报价单编辑页面**手动调整价格**

### 示例

**场景**: 
- 成本: ¥110 (CNY)
- 利润率: 20%
- 客户货币: EUR

**系统计算**:
```
售价 = 110 × 1.2 = 132
```

**问题**: 132应该是€还是¥？

**解决方案**:
1. 系统默认生成的是**数值132**（未转换）
2. 用户需要在报价单编辑时：
   - 查看实时汇率（如 1 EUR = 7.8 CNY）
   - 手动调整价格：132 ÷ 7.8 ≈ €16.92
   - 或者直接输入目标价格

## 数据库字段

### RFQ 相关表
- `rfqs.currency` - 固定 'CNY'
- `rfq_items.currency` - 固定 'CNY'

### 采购相关表
- `purchase_orders.currency` - 固定 'CNY'
- `product_cost_history.currency` - 固定 'CNY'

### 销售相关表
- `quotations.currency` - 从客户继承（可选：CNY/EUR/USD等）
- `quotation_items.currency` - 从报价单继承
- `orders.currency` - 从报价单继承
- `order_items.currency` - 从订单继承

## 迁移说明

### 现有数据处理
如果系统中已有非CNY的RFQ或采购订单：

```sql
-- 更新现有RFQ为CNY
UPDATE rfqs SET currency = 'CNY';
UPDATE rfq_items SET currency = 'CNY';

-- 更新现有采购订单为CNY
UPDATE purchase_orders SET currency = 'CNY';

-- 更新现有成本历史为CNY
UPDATE product_cost_history SET currency = 'CNY';
```

**注意**: 报价单和销售订单**不需要**更新，保持原有货币。

## 测试要点

### 1. RFQ 创建
- ✅ 创建RFQ时不再显示货币选择
- ✅ RFQ货币自动设置为CNY
- ✅ RFQ产品明细货币为CNY

### 2. 采购订单生成
- ✅ 从RFQ生成PO时货币固定为CNY
- ✅ 采购订单显示¥符号
- ✅ 成本历史记录使用CNY

### 3. 报价单转换
- ✅ RFQ转报价单时使用客户货币
- ✅ 如果客户货币是EUR，报价单显示€符号
- ✅ 如果客户货币是USD，报价单显示$符号
- ✅ 成本信息中显示CNY货币标识

### 4. 价格计算
- ✅ 成本（CNY）+ 利润率 = 售价（数值）
- ⚠️ 如果报价单货币≠CNY，提示用户手动调整
- ✅ 报价单编辑页面可以修改单价

### 5. 销售订单
- ✅ 从报价单继承货币
- ✅ 显示正确的货币符号
- ✅ PI/Invoice继承订单货币

## 优势

1. **简化操作**: 国内采购不需要选择货币
2. **减少错误**: 避免不同货币混用导致的计算错误
3. **统一管理**: 所有成本数据使用统一货币（CNY）
4. **灵活报价**: 对外报价可以根据客户选择货币
5. **清晰追溯**: 成本（CNY）和售价（可变）分离明确

## 注意事项

1. ⚠️ **货币转换非自动**: 成本CNY→报价EUR/USD需手动调整
2. ⚠️ **汇率实时性**: 用户需要自己查询实时汇率
3. ✅ **数据一致性**: 所有国内采购成本统一CNY便于对比
4. ✅ **历史兼容**: 现有报价单和订单保持原有货币

## 未来扩展

如需添加自动汇率转换功能：

1. 集成汇率API（如 exchangerate-api.com）
2. 在报价单生成时自动转换价格
3. 显示换算参考："成本¥110 ≈ €14.10 (汇率1€=7.8¥)"
4. 用户可选择接受或手动调整

---

**修改完成日期**: 2025-12-07
**影响范围**: RFQ、采购订单、产品成本模块
**向后兼容**: 是（报价单和订单保持灵活）
