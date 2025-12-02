-- 修复 files 表的 RLS 策略
-- 允许所有认证用户查看和创建文件，而不仅限于创建者

-- 删除所有可能存在的旧策略
DROP POLICY IF EXISTS "Users can view own files" ON files;
DROP POLICY IF EXISTS "Users can insert own files" ON files;
DROP POLICY IF EXISTS "Users can update own files" ON files;
DROP POLICY IF EXISTS "Users can delete own files" ON files;
DROP POLICY IF EXISTS "Authenticated users can view all files" ON files;
DROP POLICY IF EXISTS "Authenticated users can insert files" ON files;
DROP POLICY IF EXISTS "Authenticated users can update files" ON files;
DROP POLICY IF EXISTS "Authenticated users can delete files" ON files;

-- 创建新的策略：所有认证用户都可以查看文件
CREATE POLICY "Authenticated users can view all files"
ON files FOR SELECT
TO authenticated
USING (true);

-- 创建新的策略：所有认证用户都可以插入文件
CREATE POLICY "Authenticated users can insert files"
ON files FOR INSERT
TO authenticated
WITH CHECK (true);

-- 创建新的策略：所有认证用户都可以更新文件
CREATE POLICY "Authenticated users can update files"
ON files FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- 创建新的策略：所有认证用户都可以删除文件
CREATE POLICY "Authenticated users can delete files"
ON files FOR DELETE
TO authenticated
USING (true);

-- 注释说明
COMMENT ON POLICY "Authenticated users can view all files" ON files IS 
'允许所有登录用户查看所有文件，适用于团队协作场景';

COMMENT ON POLICY "Authenticated users can insert files" ON files IS 
'允许所有登录用户上传文件';

COMMENT ON POLICY "Authenticated users can update files" ON files IS 
'允许所有登录用户更新文件元数据';

COMMENT ON POLICY "Authenticated users can delete files" ON files IS 
'允许所有登录用户删除文件';
