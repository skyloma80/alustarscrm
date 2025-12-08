-- 检查 RFQ 是否存在
-- 请将 RFQ ID 替换为你实际使用的 ID

-- 查看所有 RFQ
SELECT 
  id,
  rfq_number,
  status,
  project_id,
  created_at
FROM rfqs
ORDER BY created_at DESC
LIMIT 10;

-- 查看 RFQ 的供应商报价
SELECT 
  rq.id as quotation_id,
  rq.rfq_id,
  r.rfq_number,
  s.name as supplier_name,
  rq.total_amount,
  rq.status
FROM rfq_quotations rq
JOIN rfqs r ON r.id = rq.rfq_id
JOIN suppliers s ON s.id = rq.supplier_id
ORDER BY rq.created_at DESC
LIMIT 10;

-- 查看供应商报价明细（检查是否有 SKU）
SELECT 
  rqi.id,
  rqi.quotation_id,
  rqi.product_name,
  rqi.sku,
  rqi.part_number,
  rqi.unit_price,
  rqi.quantity
FROM rfq_quotation_items rqi
ORDER BY rqi.id DESC
LIMIT 20;
