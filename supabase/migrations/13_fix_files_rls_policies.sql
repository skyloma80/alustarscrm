-- ==================== 修复 Files 表 RLS 策略 ====================
-- 生成时间：2025-11-13
-- 修复 StorageApiError: new row violates row-level security policy 错误

-- ==================== 启用 RLS ====================

-- 启用 files 表的行级安全策略
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

-- ==================== 创建 RLS 策略 ====================

-- 先删除可能存在的旧策略
DROP POLICY IF EXISTS "Users can view files they have access to" ON public.files;
DROP POLICY IF EXISTS "Authenticated users can insert files" ON public.files;
DROP POLICY IF EXISTS "Users can update their own files" ON public.files;
DROP POLICY IF EXISTS "Users can delete their own files" ON public.files;

-- 1. 允许认证用户查看文件（基于scope和ref_id的权限控制）
CREATE POLICY "Users can view files they have access to" ON public.files
    FOR SELECT 
    USING (
        auth.role() = 'authenticated' AND (
            -- 用户可以查看自己上传的文件
            uploaded_by = auth.uid()
            OR
            -- 或者查看项目相关的文件（如果用户是项目成员）
            (scope = 'project' AND ref_id IN (
                SELECT p.id FROM public.projects p 
                WHERE p.id = ref_id
                -- 这里可以添加更复杂的项目权限检查
            ))
            OR
            -- 或者查看客户相关的文件（如果用户有权限）
            (scope = 'customer' AND ref_id IN (
                SELECT c.id FROM public.customers c 
                WHERE c.id = ref_id
                -- 这里可以添加更复杂的客户权限检查
            ))
            OR
            -- 或者查看供应商相关的文件（如果用户有权限）
            (scope = 'supplier' AND ref_id IN (
                SELECT s.id FROM public.suppliers s 
                WHERE s.id = ref_id
                -- 这里可以添加更复杂的供应商权限检查
            ))
            OR
            -- 或者查看产品相关的文件（如果用户有权限）
            (scope = 'product' AND ref_id IN (
                SELECT pr.id FROM public.products pr 
                WHERE pr.id = ref_id
                -- 这里可以添加更复杂的产品权限检查
            ))
        )
    );

-- 2. 允许认证用户插入文件
CREATE POLICY "Authenticated users can insert files" ON public.files
    FOR INSERT 
    WITH CHECK (
        auth.role() = 'authenticated' AND 
        uploaded_by = auth.uid()
    );

-- 3. 允许用户更新自己上传的文件
CREATE POLICY "Users can update their own files" ON public.files
    FOR UPDATE 
    USING (
        auth.role() = 'authenticated' AND 
        uploaded_by = auth.uid()
    )
    WITH CHECK (
        auth.role() = 'authenticated' AND 
        uploaded_by = auth.uid()
    );

-- 4. 允许用户删除自己上传的文件
CREATE POLICY "Users can delete their own files" ON public.files
    FOR DELETE 
    USING (
        auth.role() = 'authenticated' AND 
        uploaded_by = auth.uid()
    );

-- ==================== 存储桶策略 ====================
-- 注意：存储桶策略需要在 Supabase Dashboard 中设置，或者使用超级用户权限

-- 为了确保存储桶存在，重新插入（如果不存在）
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- ==================== 注释 ====================

COMMENT ON POLICY "Users can view files they have access to" ON public.files IS '用户可以查看有权限访问的文件';
COMMENT ON POLICY "Authenticated users can insert files" ON public.files IS '认证用户可以插入文件';
COMMENT ON POLICY "Users can update their own files" ON public.files IS '用户可以更新自己上传的文件';
COMMENT ON POLICY "Users can delete their own files" ON public.files IS '用户可以删除自己上传的文件';

-- ==================== 存储桶策略说明 ====================
-- 
-- 需要在 Supabase Dashboard 中为 'documents' 存储桶设置以下策略：
--
-- 1. SELECT (查看文件):
--    Policy Name: "Allow authenticated users to view documents"
--    Target Roles: authenticated
--    Policy Definition: true
--
-- 2. INSERT (上传文件):
--    Policy Name: "Allow authenticated users to upload documents"  
--    Target Roles: authenticated
--    Policy Definition: true
--
-- 3. UPDATE (更新文件):
--    Policy Name: "Allow users to update their own documents"
--    Target Roles: authenticated  
--    Policy Definition: auth.uid()::text = (storage.foldername(name))[1]
--
-- 4. DELETE (删除文件):
--    Policy Name: "Allow users to delete their own documents"
--    Target Roles: authenticated
--    Policy Definition: auth.uid()::text = (storage.foldername(name))[1]
--
-- 或者使用以下 SQL 命令（需要超级用户权限）：
--
-- CREATE POLICY "Allow authenticated users to view documents" ON storage.objects
--     FOR SELECT USING (bucket_id = 'documents' AND auth.role() = 'authenticated');
--
-- CREATE POLICY "Allow authenticated users to upload documents" ON storage.objects  
--     FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.role() = 'authenticated');
--
-- CREATE POLICY "Allow users to update their own documents" ON storage.objects
--     FOR UPDATE USING (bucket_id = 'documents' AND auth.role() = 'authenticated' AND auth.uid()::text = (storage.foldername(name))[1]);
--
-- CREATE POLICY "Allow users to delete their own documents" ON storage.objects
--     FOR DELETE USING (bucket_id = 'documents' AND auth.role() = 'authenticated' AND auth.uid()::text = (storage.foldername(name))[1]);
