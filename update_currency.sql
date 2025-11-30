-- 更新现有 RFQ 的货币为人民币
UPDATE public.rfqs
SET currency = 'CNY'
WHERE currency = 'USD' OR currency IS NULL;

-- 更新现有 RFQ items 的货币为人民币
UPDATE public.rfq_items
SET currency = 'CNY'
WHERE currency = 'USD' OR currency IS NULL;

-- 更新现有报价的货币为人民币
UPDATE public.rfq_quotations
SET currency = 'CNY'
WHERE currency = 'USD' OR currency IS NULL;

-- 显示更新结果
SELECT 'RFQs updated' as table_name, COUNT(*) as count FROM public.rfqs WHERE currency = 'CNY'
UNION ALL
SELECT 'RFQ items updated', COUNT(*) FROM public.rfq_items WHERE currency = 'CNY'
UNION ALL
SELECT 'Quotations updated', COUNT(*) FROM public.rfq_quotations WHERE currency = 'CNY';
