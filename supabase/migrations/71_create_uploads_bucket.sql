-- 创建 uploads bucket 用于网盘功能
-- 替代 documents bucket 作为主要的文件存储桶

-- 创建 uploads bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('uploads', 'uploads', true)
ON CONFLICT (id) DO NOTHING;

-- 设置 uploads bucket 为公开可访问
UPDATE storage.buckets 
SET public = true 
WHERE id = 'uploads';

-- 删除可能存在的旧策略
DROP POLICY IF EXISTS "允许认证用户上传文件" ON storage.objects;
DROP POLICY IF EXISTS "允许认证用户查看文件" ON storage.objects;
DROP POLICY IF EXISTS "允许认证用户删除文件" ON storage.objects;
DROP POLICY IF EXISTS "允许认证用户更新文件" ON storage.objects;

-- RLS 策略：允许认证用户上传
CREATE POLICY "uploads_insert_policy" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'uploads');

-- RLS 策略：允许认证用户查看文件
CREATE POLICY "uploads_select_policy" 
ON storage.objects FOR SELECT 
TO authenticated 
USING (bucket_id = 'uploads');

-- RLS 策略：允许认证用户删除文件
CREATE POLICY "uploads_delete_policy" 
ON storage.objects FOR DELETE 
TO authenticated 
USING (bucket_id = 'uploads');

-- RLS 策略：允许认证用户更新文件
CREATE POLICY "uploads_update_policy" 
ON storage.objects FOR UPDATE 
TO authenticated 
USING (bucket_id = 'uploads');
