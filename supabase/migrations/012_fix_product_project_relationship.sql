-- ==================== 修复产品和项目的关系 ====================
-- 将一对多关系改为多对多关系
-- 一个产品可以属于多个项目，一个项目可以有多个产品

-- 创建产品-项目关联表（多对多）
CREATE TABLE IF NOT EXISTS public.products_projects (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    -- 确保同一个产品不会重复添加到同一个项目
    UNIQUE(product_id, project_id)
);

-- 添加索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_products_projects_product_id ON public.products_projects(product_id);
CREATE INDEX IF NOT EXISTS idx_products_projects_project_id ON public.products_projects(project_id);

-- 迁移现有数据：将products表中的project_id数据迁移到关联表
INSERT INTO public.products_projects (product_id, project_id, added_at)
SELECT id, project_id, created_at
FROM public.products
WHERE project_id IS NOT NULL
ON CONFLICT (product_id, project_id) DO NOTHING;

-- 注释：保留products表的project_id字段以保持向后兼容
-- 但新功能应该使用products_projects表
-- 未来版本可以考虑完全移除project_id字段

COMMENT ON TABLE public.products_projects IS '产品和项目的多对多关联表';
COMMENT ON COLUMN public.products_projects.product_id IS '产品ID';
COMMENT ON COLUMN public.products_projects.project_id IS '项目ID';
COMMENT ON COLUMN public.products_projects.added_by IS '添加此关联的用户';
COMMENT ON COLUMN public.products_projects.added_at IS '添加时间';
COMMENT ON COLUMN public.products_projects.notes IS '备注（可选）';

-- 创建辅助函数：获取产品关联的所有项目ID
CREATE OR REPLACE FUNCTION public.get_product_projects(product_uuid TEXT)
RETURNS TEXT[] AS $$
BEGIN
  RETURN ARRAY(
    SELECT project_id 
    FROM public.products_projects 
    WHERE product_id = product_uuid
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 创建辅助函数：获取项目关联的所有产品ID
CREATE OR REPLACE FUNCTION public.get_project_products(project_uuid TEXT)
RETURNS TEXT[] AS $$
BEGIN
  RETURN ARRAY(
    SELECT product_id 
    FROM public.products_projects 
    WHERE project_id = project_uuid
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 创建辅助函数：检查产品是否属于项目
CREATE OR REPLACE FUNCTION public.is_product_in_project(product_uuid TEXT, project_uuid TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS(
    SELECT 1 
    FROM public.products_projects 
    WHERE product_id = product_uuid AND project_id = project_uuid
  );
END;
$$ LANGUAGE plpgsql STABLE;
