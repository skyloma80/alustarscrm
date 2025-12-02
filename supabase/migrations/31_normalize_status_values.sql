-- 统一所有表的 status 字段为小写约定
-- 这个迁移将现有数据转换为小写，并更新约束

-- 1. 更新 quotations 表的现有数据
UPDATE quotations
SET status = LOWER(status)
WHERE status IN ('Draft', 'Sent', 'Accepted', 'Rejected', 'Expired');

-- 2. 更新 purchase_orders 表的现有数据  
UPDATE purchase_orders
SET status = LOWER(status)
WHERE status IN ('Draft', 'Sent', 'Confirmed', 'Received', 'Cancelled');

-- 3. 更新 quotations 表的约束（如果存在）
ALTER TABLE quotations DROP CONSTRAINT IF EXISTS quotations_status_check;
ALTER TABLE quotations ADD CONSTRAINT quotations_status_check 
  CHECK (status IN ('draft', 'sent', 'accepted', 'rejected', 'expired'));

-- 4. 更新 purchase_orders 表的约束（如果存在）
ALTER TABLE purchase_orders DROP CONSTRAINT IF EXISTS purchase_orders_status_check;
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_status_check 
  CHECK (status IN ('draft', 'sent', 'confirmed', 'received', 'cancelled'));

-- 5. RFQ 表约束已经是小写，无需修改
-- rfqs_status_check: ('draft', 'sent', 'quoted', 'closed')

-- 添加注释
COMMENT ON COLUMN quotations.status IS 'Status: draft, sent, accepted, rejected, expired';
COMMENT ON COLUMN purchase_orders.status IS 'Status: draft, sent, confirmed, received, cancelled';
COMMENT ON COLUMN rfqs.status IS 'Status: draft, sent, quoted, closed';
