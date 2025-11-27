-- ============================================
-- 数据库迁移模板
-- ============================================
-- 
-- 使用说明：
-- 1. 复制此文件到 supabase/migrations/ 目录
-- 2. 重命名为 XXX_description.sql (XXX为序号，如001)
-- 3. 根据需求修改表结构
-- 4. 运行迁移: npx supabase db push
--
-- 最佳实践：
-- - 每个迁移文件只做一件事
-- - 使用有意义的文件名描述变更
-- - 添加详细的注释
-- - 总是使用 IF NOT EXISTS 避免重复创建
-- - 为外键和索引使用有意义的名称
-- ============================================

-- ============================================
-- 1. 创建基础表
-- ============================================

-- 示例表：customers (客户表)
CREATE TABLE IF NOT EXISTS public.customers (
  -- 主键
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 基本信息
  name TEXT NOT NULL,
  name_cn TEXT,  -- 中文名称（如适用）
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  
  -- 分类和状态
  category TEXT NOT NULL DEFAULT 'general',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending')),
  
  -- 扩展信息（使用JSONB存储灵活数据）
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- 关联字段
  created_by UUID REFERENCES auth.users(id),
  assigned_to UUID REFERENCES auth.users(id),
  
  -- 时间戳
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ  -- 软删除
);

-- 添加表注释
COMMENT ON TABLE public.customers IS '客户信息表';
COMMENT ON COLUMN public.customers.id IS '客户唯一标识';
COMMENT ON COLUMN public.customers.name IS '客户名称';
COMMENT ON COLUMN public.customers.metadata IS '扩展信息(JSONB)';

-- ============================================
-- 2. 创建关联表（多对多）
-- ============================================

-- 示例：用户-客户关联表
CREATE TABLE IF NOT EXISTS public.user_customers (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'viewer', -- 权限角色
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, customer_id)
);

COMMENT ON TABLE public.user_customers IS '用户-客户关联表';

-- ============================================
-- 3. 创建索引
-- ============================================

-- 单列索引
CREATE INDEX IF NOT EXISTS idx_customers_email 
ON public.customers(email);

CREATE INDEX IF NOT EXISTS idx_customers_status 
ON public.customers(status);

CREATE INDEX IF NOT EXISTS idx_customers_created_by 
ON public.customers(created_by);

-- 复合索引（多列）
CREATE INDEX IF NOT EXISTS idx_customers_status_category 
ON public.customers(status, category);

-- 时间范围查询索引
CREATE INDEX IF NOT EXISTS idx_customers_created_at 
ON public.customers(created_at DESC);

-- JSONB字段索引（GIN索引）
CREATE INDEX IF NOT EXISTS idx_customers_metadata 
ON public.customers USING GIN (metadata);

-- 全文搜索索引（如需要）
CREATE INDEX IF NOT EXISTS idx_customers_name_search 
ON public.customers USING GIN (to_tsvector('simple', name));

-- 部分索引（只索引特定条件的行）
CREATE INDEX IF NOT EXISTS idx_customers_active 
ON public.customers(created_at) 
WHERE status = 'active' AND deleted_at IS NULL;

-- ============================================
-- 4. Row Level Security (RLS)
-- ============================================

-- 启用RLS
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- 策略：用户可以查看自己创建的客户
CREATE POLICY "Users can view own customers"
ON public.customers
FOR SELECT
USING (
  auth.uid() = created_by
  OR
  auth.uid() IN (
    SELECT user_id 
    FROM public.user_customers 
    WHERE customer_id = customers.id
  )
);

-- 策略：用户可以插入客户
CREATE POLICY "Users can insert customers"
ON public.customers
FOR INSERT
WITH CHECK (auth.uid() = created_by);

-- 策略：用户可以更新自己创建的客户
CREATE POLICY "Users can update own customers"
ON public.customers
FOR UPDATE
USING (auth.uid() = created_by)
WITH CHECK (auth.uid() = created_by);

-- 策略：用户可以删除自己创建的客户（软删除）
CREATE POLICY "Users can delete own customers"
ON public.customers
FOR DELETE
USING (auth.uid() = created_by);

-- 策略：管理员可以查看所有客户
CREATE POLICY "Admins can view all customers"
ON public.customers
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role_id IN (
      SELECT id FROM public.roles WHERE name = 'admin'
    )
  )
);

-- ============================================
-- 5. 触发器和函数
-- ============================================

-- 自动更新 updated_at 字段
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为表添加触发器
CREATE TRIGGER update_customers_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- 软删除函数
CREATE OR REPLACE FUNCTION public.soft_delete_customer(customer_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.customers
  SET deleted_at = NOW()
  WHERE id = customer_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 统计函数示例
CREATE OR REPLACE FUNCTION public.get_customer_count_by_status()
RETURNS TABLE (
  status TEXT,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    customers.status,
    COUNT(*)::BIGINT
  FROM public.customers
  WHERE deleted_at IS NULL
  GROUP BY customers.status;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 6. 视图（可选）
-- ============================================

-- 创建视图：活跃客户
CREATE OR REPLACE VIEW public.active_customers AS
SELECT 
  id,
  name,
  email,
  phone,
  category,
  created_at,
  updated_at
FROM public.customers
WHERE status = 'active' 
  AND deleted_at IS NULL;

-- 为视图添加注释
COMMENT ON VIEW public.active_customers IS '活跃客户视图';

-- ============================================
-- 7. 外键约束（如果表已存在）
-- ============================================

-- 添加外键约束
-- ALTER TABLE public.customers
-- ADD CONSTRAINT fk_customers_created_by
-- FOREIGN KEY (created_by)
-- REFERENCES auth.users(id)
-- ON DELETE SET NULL;

-- ============================================
-- 8. 修改现有表（ALTER TABLE）
-- ============================================

-- 添加新列
-- ALTER TABLE public.customers 
-- ADD COLUMN IF NOT EXISTS company TEXT;

-- 修改列类型
-- ALTER TABLE public.customers 
-- ALTER COLUMN phone TYPE VARCHAR(20);

-- 添加约束
-- ALTER TABLE public.customers 
-- ADD CONSTRAINT check_email_format 
-- CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$');

-- 删除列
-- ALTER TABLE public.customers 
-- DROP COLUMN IF EXISTS old_column;

-- ============================================
-- 9. 数据迁移示例
-- ============================================

-- 更新现有数据
-- UPDATE public.customers
-- SET category = 'vip'
-- WHERE status = 'active'
--   AND created_at < NOW() - INTERVAL '1 year';

-- 数据转换
-- UPDATE public.customers
-- SET metadata = jsonb_set(
--   metadata,
--   '{is_verified}',
--   'true'::jsonb
-- )
-- WHERE email IS NOT NULL;

-- ============================================
-- 10. 回滚脚本（建议单独文件）
-- ============================================

-- 如果需要回滚此迁移，创建对应的回滚脚本
-- 文件名: XXX_description_rollback.sql

/*
-- 删除视图
DROP VIEW IF EXISTS public.active_customers;

-- 删除触发器
DROP TRIGGER IF EXISTS update_customers_updated_at ON public.customers;

-- 删除函数
DROP FUNCTION IF EXISTS public.update_updated_at_column();
DROP FUNCTION IF EXISTS public.soft_delete_customer(UUID);
DROP FUNCTION IF EXISTS public.get_customer_count_by_status();

-- 删除RLS策略
DROP POLICY IF EXISTS "Users can view own customers" ON public.customers;
DROP POLICY IF EXISTS "Users can insert customers" ON public.customers;
DROP POLICY IF EXISTS "Users can update own customers" ON public.customers;
DROP POLICY IF EXISTS "Users can delete own customers" ON public.customers;
DROP POLICY IF EXISTS "Admins can view all customers" ON public.customers;

-- 删除索引
DROP INDEX IF EXISTS idx_customers_email;
DROP INDEX IF EXISTS idx_customers_status;
DROP INDEX IF EXISTS idx_customers_created_by;
DROP INDEX IF EXISTS idx_customers_status_category;
DROP INDEX IF EXISTS idx_customers_created_at;
DROP INDEX IF EXISTS idx_customers_metadata;
DROP INDEX IF EXISTS idx_customers_name_search;
DROP INDEX IF EXISTS idx_customers_active;

-- 删除表
DROP TABLE IF EXISTS public.user_customers;
DROP TABLE IF EXISTS public.customers;
*/

-- ============================================
-- 完成
-- ============================================
