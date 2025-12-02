-- 创建Storage Buckets用于文件存储
-- 用于RFQ附件、项目文档等

-- 创建documents bucket（简化版，只包含基本字段）
INSERT INTO storage.buckets (id, name, public)
VALUES (
  'documents',
  'documents',
  false  -- 私有bucket，需要认证
)
ON CONFLICT (id) DO NOTHING;

-- 注意：文件大小限制和MIME类型限制需要在Supabase Dashboard或通过其他方式配置
