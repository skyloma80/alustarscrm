-- ==========================================
-- Migration 64: 修复订单文档要求配置
-- 日期: 2025-12-08
-- 说明: 将不合理的必需文档改为可选
-- ==========================================

-- 1. 将procurement阶段的"供应商采购订单"改为可选
-- 原因：采购订单是内部文档，不应作为订单推进的必需条件
UPDATE order_document_requirements
SET 
  is_required = false,
  description = '向供应商下达的采购订单（内部文档，可选）'
WHERE document_type = 'supplier_purchase_order'
  AND order_status = 'procurement';

-- 2. （可选）将预付款凭证改为可选
-- 原因：月结客户、信用证客户不需要预付款
-- 如果需要启用，取消下面的注释：
/*
UPDATE order_document_requirements
SET 
  is_required = false,
  description = '定金收款凭证（月结/信用证客户可选）'
WHERE document_type = 'deposit_receipt'
  AND order_status = 'confirmed';
*/

-- 3. （可选）将验货报告改为可选
-- 原因：不是所有产品都需要第三方验货
-- 如果需要启用，取消下面的注释：
/*
UPDATE order_document_requirements
SET 
  is_required = false,
  description = '第三方验货机构出具的报告（根据产品要求）'
WHERE document_type = 'inspection_report'
  AND order_status = 'ready_to_ship';
*/

-- 验证修改结果
SELECT 
  order_status,
  document_type,
  document_name,
  is_required,
  description
FROM order_document_requirements
WHERE document_type IN ('supplier_purchase_order', 'deposit_receipt', 'inspection_report')
ORDER BY order_status, sort_order;

-- ==========================================
-- 说明
-- ==========================================
COMMENT ON TABLE order_document_requirements IS 
'订单文档要求配置表

文档必需性原则：
1. 海关/法律必需：CI、装箱单、提单、报关单（必需）
2. 客户要求：PI、客户PO、签收单（必需）
3. 财务必需：全款收齐凭证（必需）
4. 内部管理：供应商PO、合同、照片等（可选）

建议只对真正必需的文档设置 is_required=true，
其他文档作为推荐，给予提示但不强制。';
