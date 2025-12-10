-- 创建 uploads bucket (如果不存在)
INSERT INTO storage.buckets (id, name, public)
VALUES ('uploads', 'uploads', true)
ON CONFLICT (id) DO NOTHING;

-- 设置 uploads bucket 的访问策略
-- 允许所有人读取文件
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'uploads');

-- 允许所有人上传文件
CREATE POLICY "Public Upload"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'uploads');

-- 允许所有人删除文件
CREATE POLICY "Public Delete"
ON storage.objects FOR DELETE
USING (bucket_id = 'uploads');
