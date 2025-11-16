-- 2025-11-15
-- 采购订单表和报价表支持独立（project_id可为NULL）

-- 修改purchase_orders表
ALTER TABLE public.purchase_orders
ALTER COLUMN project_id DROP NOT NULL;

-- 修改quotations表
ALTER TABLE public.quotations
ALTER COLUMN project_id DROP NOT NULL;
