-- ==========================================
-- 修复：将"供应商采购订单"改为可选
-- 原因：采购订单是内部文档，不应作为订单推进的必需条件
-- ==========================================

-- 查看当前配置
SELECT 
  order_status,
  document_type,
  document_name,
  is_required,
  description
FROM order_document_requirements
WHERE document_type = 'supplier_purchase_order';

-- 修改为可选（is_required = false）
UPDATE order_document_requirements
SET 
  is_required = false,
  description = '向供应商下达的采购订单（可选，根据实际情况）'
WHERE document_type = 'supplier_purchase_order'
  AND order_status = 'procurement';

-- 验证修改
SELECT 
  order_status,
  document_type,
  document_name,
  is_required,
  description
FROM order_document_requirements
WHERE document_type = 'supplier_purchase_order';

-- ==========================================
-- 说明
-- ==========================================
/*
修改理由：

1. **业务灵活性**
   - 现货采购不需要PO
   - 小额订单可简化流程
   - 库存销售无需采购

2. **文档性质**
   - 采购订单是内部管理文档
   - 不是客户要求或海关必需文档
   - 应该根据实际情况决定是否创建

3. **真正必需的文档**（保持required=true）
   - procurement阶段：无（全部改为可选）
   - confirmed阶段：PI、客户PO、定金凭证
   - ready_to_ship阶段：验货报告
   - shipped阶段：商业发票、装箱单、提单、报关单
   - delivered阶段：客户签收单
   - completed阶段：全款收齐凭证

建议的procurement阶段文档（全部可选）：
- 供应商采购订单（可选）
- 供应商合同（可选）
- 付款凭证（可选）
*/
