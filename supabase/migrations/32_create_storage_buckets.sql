-- 创建Storage Buckets用于文件存储
-- 用于RFQ附件、项目文档等

-- 创建documents bucket（使用新的Supabase Storage API）
INSERT INTO storage.buckets (id, name)
VALUES ('documents', 'documents')
ON CONFLICT (id) DO NOTHING;

-- 注意：公开访问权限通过RLS策略控制
