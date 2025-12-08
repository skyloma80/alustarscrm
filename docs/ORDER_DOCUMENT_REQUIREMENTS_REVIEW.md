# 销售订单文档清单配置审查

## 当前配置（必需文档）

### ✅ confirmed（已确认）阶段
| 文档 | 必需 | 合理性 | 说明 |
|------|------|--------|------|
| 形式发票（PI） | ✅ | ✅ 合理 | 客户申请信用证、外汇审批必需 |
| 客户采购订单 | ✅ | ✅ 合理 | 正式订单确认 |
| 预付款凭证 | ✅ | ⚠️ 可商榷 | 部分订单可能是月结/信用证，不需要预付 |
| 销售合同 | ❌ | ✅ 合理 | 可选，看业务需求 |
| 客户确认邮件 | ❌ | ✅ 合理 | 可选 |

### ❌ procurement（采购中）阶段 - **需要修改**
| 文档 | 必需 | 合理性 | 说明 |
|------|------|--------|------|
| 供应商采购订单 | ✅ | ❌ **不合理** | 内部文档，不应必需 |
| 供应商合同 | ❌ | ✅ 合理 | 可选 |
| 付款凭证 | ❌ | ✅ 合理 | 可选 |

**建议**：procurement阶段的所有文档都应该是**可选**的。

### ✅ ready_to_ship（待发货）阶段
| 文档 | 必需 | 合理性 | 说明 |
|------|------|--------|------|
| 第三方验货报告 | ✅ | ⚠️ 可商榷 | 不是所有产品都需要第三方验货 |
| 供应商质检报告 | ❌ | ✅ 合理 | 可选 |
| 成品照片 | ❌ | ✅ 合理 | 可选 |

**建议**：验货报告可能不是所有订单都需要，建议改为可选。

### ✅ shipped（已发货）阶段
| 文档 | 必需 | 合理性 | 说明 |
|------|------|--------|------|
| 商业发票（CI） | ✅ | ✅ 合理 | 报关和收汇必需 |
| 装箱单 | ✅ | ✅ 合理 | 报关必需 |
| 提单（B/L或AWB） | ✅ | ✅ 合理 | 运输必需 |
| 报关单 | ✅ | ✅ 合理 | 出口必需 |
| 原产地证 | ❌ | ✅ 合理 | 部分国家需要 |
| 保险单 | ❌ | ✅ 合理 | CIF条款需要 |
| 熏蒸证书 | ❌ | ✅ 合理 | 木质包装需要 |
| 质检证书 | ❌ | ✅ 合理 | 特定产品需要 |

### ✅ delivered（已交付）阶段
| 文档 | 必需 | 合理性 | 说明 |
|------|------|--------|------|
| 客户签收单（POD） | ✅ | ✅ 合理 | 确认交付完成 |
| 到货照片 | ❌ | ✅ 合理 | 可选 |
| 客户验收报告 | ❌ | ✅ 合理 | 可选 |
| 尾款凭证 | ❌ | ✅ 合理 | 部分订单没有尾款 |

### ✅ completed（已完成）阶段
| 文档 | 必需 | 合理性 | 说明 |
|------|------|--------|------|
| 全款收齐凭证 | ✅ | ✅ 合理 | 确认财务结清 |

## 建议修改汇总

### 🔴 必须修改
1. **procurement阶段**：所有文档改为可选
   - 供应商采购订单：true → false
   - 供应商合同：保持 false
   - 付款凭证：保持 false

### 🟡 建议修改（可选）
2. **confirmed阶段**：预付款凭证改为可选
   - 原因：月结客户、信用证客户不需要预付款
   - 预付款凭证：true → false

3. **ready_to_ship阶段**：验货报告改为可选
   - 原因：不是所有产品都需要第三方验货
   - 第三方验货报告：true → false

## 修正后的必需文档清单

### 各阶段核心必需文档
- **confirmed**: PI、客户PO
- **procurement**: 无必需文档
- **ready_to_ship**: 无必需文档（或根据产品类型动态设置）
- **shipped**: CI、装箱单、提单、报关单
- **delivered**: 客户签收单
- **completed**: 全款收齐凭证

## 实施方案

### 方案A：全部改为可选（推荐）
```sql
-- 将procurement阶段所有文档改为可选
UPDATE order_document_requirements
SET is_required = false
WHERE order_status = 'procurement';
```

### 方案B：只改供应商采购订单
```sql
-- 只改供应商采购订单
UPDATE order_document_requirements
SET is_required = false
WHERE document_type = 'supplier_purchase_order';
```

### 方案C：完整优化（最佳）
```sql
-- 1. procurement阶段全部改为可选
UPDATE order_document_requirements
SET is_required = false
WHERE order_status = 'procurement';

-- 2. 预付款改为可选（confirmed阶段）
UPDATE order_document_requirements
SET is_required = false
WHERE document_type = 'deposit_receipt';

-- 3. 验货报告改为可选（ready_to_ship阶段）
UPDATE order_document_requirements
SET is_required = false
WHERE document_type = 'inspection_report';
```

## 业务逻辑建议

### 文档检查策略
不应该简单地根据 `is_required` 字段来阻止订单推进，而应该：

1. **警告提示**：缺少推荐文档时给予警告，但允许继续
2. **强制检查**：只对真正必需的文档（CI、提单等）进行强制检查
3. **动态配置**：根据订单类型、贸易条款等动态调整必需文档

### 推荐的强制文档
- **shipped阶段**：CI、装箱单、提单、报关单（真正必需）
- **completed阶段**：全款收齐凭证
- **其他阶段**：建议改为警告，不强制

## 用户体验改进

### 当前问题
- 用户被要求上传"供应商采购订单"才能推进
- 实际业务中可能不需要
- 导致流程卡住

### 改进后
- 系统提示"建议上传供应商采购订单"
- 但允许用户跳过
- 保持业务灵活性

## 相关代码

### 文档检查逻辑
**文件**: `app/api/orders/[id]/documents/check/route.ts`

应该修改为：
```typescript
// 区分必需和推荐
const required = requirements.filter(r => r.is_required && isTrulyRequired(r))
const recommended = requirements.filter(r => !r.is_required || !isTrulyRequired(r))

// 只对真正必需的文档进行强制检查
if (required.some(r => !uploadedTypes.includes(r.document_type))) {
  return { canProceed: false, missingRequired: [...] }
}

// 推荐文档只给警告
return {
  canProceed: true,
  missingRecommended: recommended.filter(...)
}
```
