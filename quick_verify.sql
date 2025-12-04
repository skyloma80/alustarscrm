-- 快速验证 Migration 50
SELECT 'Tables Created:' as check_name, COUNT(*)::text as result
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('order_payments', 'shipments', 'customs_clearance', 'invoices', 'order_document_requirements')
UNION ALL
SELECT 'Document Configs:', COUNT(*)::text
FROM order_document_requirements
UNION ALL
SELECT 'business_model Field:', CASE WHEN EXISTS (
  SELECT 1 FROM information_schema.columns 
  WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'business_model'
) THEN 'EXISTS' ELSE 'MISSING' END;
