-- =====================================================
-- 修复 rfq_product_selections 表以支持新的RFQ系统
-- =====================================================

-- 1. 添加 rfq_item_id 字段
ALTER TABLE public.rfq_product_selections
ADD COLUMN IF NOT EXISTS rfq_item_id TEXT REFERENCES public.rfq_items(id) ON DELETE CASCADE;

-- 2. 修改 product_id 为可空
ALTER TABLE public.rfq_product_selections
ALTER COLUMN product_id DROP NOT NULL;

-- 3. 修改 rfq_id 外键，直接引用新的 rfqs 表
-- 先删除旧的外键约束
ALTER TABLE public.rfq_product_selections
DROP CONSTRAINT IF EXISTS rfq_product_selections_rfq_id_fkey;

-- 添加新的外键约束（引用新表 rfqs）
ALTER TABLE public.rfq_product_selections
ADD CONSTRAINT rfq_product_selections_rfq_id_fkey
FOREIGN KEY (rfq_id) REFERENCES public.rfqs(id) ON DELETE CASCADE;

-- 4. 删除旧的唯一约束
ALTER TABLE public.rfq_product_selections
DROP CONSTRAINT IF EXISTS rfq_product_selections_rfq_id_product_id_key;

-- 5. 添加新的唯一约束
-- 优先使用 rfq_item_id，如果没有则使用 product_id
CREATE UNIQUE INDEX IF NOT EXISTS idx_rfq_selections_unique
ON public.rfq_product_selections(rfq_id, COALESCE(rfq_item_id, product_id));

-- 6. 添加索引
CREATE INDEX IF NOT EXISTS idx_rfq_product_selections_rfq_item ON public.rfq_product_selections(rfq_item_id);

-- 7. 更新表注释
COMMENT ON TABLE public.rfq_product_selections IS 'RFQ比价后产品级别的供应商选择记录（支持混合采购和新RFQ系统）';
COMMENT ON COLUMN public.rfq_product_selections.rfq_item_id IS 'RFQ产品项ID（新系统使用）';
COMMENT ON COLUMN public.rfq_product_selections.product_id IS '产品ID（可选，旧系统使用）';

-- 8. 创建视图，方便查询
CREATE OR REPLACE VIEW v_rfq_product_selections AS
SELECT 
    s.*,
    CASE 
        WHEN s.rfq_item_id IS NOT NULL THEN ri.product_name
        WHEN s.product_id IS NOT NULL THEN p.name
        ELSE 'Unknown'
    END as product_name,
    ri.sku as rfq_item_sku,
    ri.quantity as rfq_item_quantity,
    ri.unit as rfq_item_unit,
    p.name as linked_product_name,
    p.sku as linked_product_sku,
    sup.name as supplier_name,
    q.quotation_number
FROM public.rfq_product_selections s
LEFT JOIN public.rfq_items ri ON s.rfq_item_id = ri.id
LEFT JOIN public.products p ON s.product_id = p.id
LEFT JOIN public.suppliers sup ON s.selected_supplier_id = sup.id
LEFT JOIN public.rfq_quotations q ON s.selected_quotation_id = q.id;

COMMENT ON VIEW v_rfq_product_selections IS 'RFQ产品选择视图（包含产品和供应商详情）';
