-- 修复PI文档的document_type
-- 将所有使用 'pi' 作为document_type的文档更新为 'proforma_invoice'
-- 以匹配 order_document_requirements 表中的配置

UPDATE files
SET document_type = 'proforma_invoice'
WHERE document_type = 'pi'
  AND scope = 'order'
  AND tags @> ARRAY['pi']::text[];

-- 验证更新
-- SELECT id, name, document_type, scope, ref_id, tags
-- FROM files
-- WHERE document_type IN ('pi', 'proforma_invoice')
--   AND scope = 'order';
