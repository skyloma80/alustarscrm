-- ==================== Storage 存储桶设置 ====================
-- 生成时间：2025-11-13
-- 创建文档存储桶和相关权限策略

-- ==================== 创建存储桶 ====================

-- 插入documents存储桶
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- ==================== RLS 策略 ====================
-- 注意: Storage RLS 策略通常在 Supabase Dashboard 中设置
-- 或者需要超级用户权限来执行，这里仅作为参考

-- Storage policies 需要在 Supabase Dashboard 中手动设置:
-- 1. 进入 Storage -> Policies
-- 2. 为 documents 桶添加以下策略:
--    - SELECT: auth.role() = 'authenticated'
--    - INSERT: auth.role() = 'authenticated' 
--    - UPDATE: auth.role() = 'authenticated' AND auth.uid()::text = owner
--    - DELETE: auth.role() = 'authenticated' AND auth.uid()::text = owner

-- ==================== 辅助函数 ====================

-- 获取文件的公共URL（如果需要）
CREATE OR REPLACE FUNCTION public.get_document_url(file_path TEXT)
RETURNS TEXT
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT 
    CASE 
      WHEN file_path IS NULL OR file_path = '' THEN NULL
      ELSE 'storage/v1/object/public/documents/' || file_path
    END;
$$;

-- 注释
COMMENT ON FUNCTION public.get_document_url IS '获取文档的访问URL';
