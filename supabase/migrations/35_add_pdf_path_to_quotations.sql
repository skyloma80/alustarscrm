-- 为quotations表添加PDF文件路径字段
-- 用于存储已发送报价单的PDF文件在Supabase Storage中的路径

ALTER TABLE quotations
ADD COLUMN IF NOT EXISTS pdf_file_path TEXT;

COMMENT ON COLUMN quotations.pdf_file_path IS 'PDF文件在Supabase Storage中的路径';

-- 为pdf_file_path字段添加索引，方便查询
CREATE INDEX IF NOT EXISTS idx_quotations_pdf_file_path 
ON quotations(pdf_file_path) 
WHERE pdf_file_path IS NOT NULL;
