-- ==================== 产品管理表 ====================
-- 生成时间：2025-11-13
-- 包含：产品分类、产品、产品项目关联表（整合AI和文档处理功能）
-- 无ALTER操作，纯净建表SQL

-- ==================== 产品分类表 ====================

CREATE TABLE IF NOT EXISTS public.product_categories (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    name_cn TEXT,
    description TEXT,
    parent_id TEXT REFERENCES public.product_categories(id) ON DELETE SET NULL, -- 支持分类层级
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 产品表 ====================

CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    sku TEXT NOT NULL UNIQUE,
    part_number TEXT, -- 零件号/型号
    name TEXT NOT NULL,
    name_cn TEXT,
    description TEXT,
    description_cn TEXT,
    
    -- 关联字段
    category_id TEXT REFERENCES public.product_categories(id) ON DELETE SET NULL,
    project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL, -- 保留向后兼容
    supplier_id TEXT REFERENCES public.suppliers(id) ON DELETE SET NULL,
    
    -- 规格和单位
    specs JSONB, -- 规格参数 JSON格式
    unit TEXT DEFAULT 'pcs', -- 单位
    moq INTEGER DEFAULT 1, -- 最小订货量
    
    -- 成本信息
    price_with_tax DECIMAL(15, 2), -- 含税成本价格
    price_without_tax DECIMAL(15, 2), -- 不含税成本价格
    tax_refund_rate DECIMAL(5, 2), -- 出口退税率
    currency TEXT DEFAULT 'USD', -- 成本货币
    
    -- 物理属性
    packaging_info TEXT, -- 包装信息
    weight DECIMAL(15, 3), -- 重量（kg）
    volume DECIMAL(15, 3), -- 体积（m³）
    
    -- 附件和分类
    images TEXT[] DEFAULT '{}', -- 图片URL数组
    attachments TEXT[] DEFAULT '{}', -- 附件URL数组
    hs_code TEXT, -- 海关编码
    tags TEXT[] DEFAULT '{}', -- 标签数组
    status TEXT DEFAULT 'Active', -- Active, Inactive, Discontinued
    notes TEXT,
    
    -- AI智能处理扩展字段（基于Excel导入等功能）
    ai_status TEXT DEFAULT 'none', -- none, pending, processing, completed, failed
    ai_result JSONB DEFAULT '{}'::jsonb, -- AI分析结果，包含数据质量评估、业务洞察等
    excel_sheets JSONB DEFAULT '{}'::jsonb, -- Excel工作表信息
    excel_rows INTEGER, -- 表格行数
    excel_columns INTEGER, -- 表格列数
    excel_has_headers BOOLEAN, -- 是否包含表头
    
    -- 文档提取元数据
    extraction_metadata JSONB DEFAULT '{}'::jsonb, -- 提取方法、来源文档、置信度等
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 产品项目关联表 ====================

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

-- ==================== 索引 ====================

-- 产品分类表索引
CREATE INDEX IF NOT EXISTS idx_product_categories_parent_id ON public.product_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_product_categories_is_active ON public.product_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_product_categories_sort_order ON public.product_categories(sort_order);

-- 产品表索引
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_project_id ON public.products(project_id);
CREATE INDEX IF NOT EXISTS idx_products_supplier_id ON public.products(supplier_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_ai_status ON public.products(ai_status);
CREATE INDEX IF NOT EXISTS idx_products_hs_code ON public.products(hs_code);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);

-- JSONB字段索引
CREATE INDEX IF NOT EXISTS idx_products_specs ON public.products USING gin(specs);
CREATE INDEX IF NOT EXISTS idx_products_ai_result ON public.products USING gin(ai_result);
CREATE INDEX IF NOT EXISTS idx_products_excel_sheets ON public.products USING gin(excel_sheets);
CREATE INDEX IF NOT EXISTS idx_products_extraction_metadata ON public.products USING gin(extraction_metadata);

-- 产品项目关联表索引
CREATE INDEX IF NOT EXISTS idx_products_projects_product_id ON public.products_projects(product_id);
CREATE INDEX IF NOT EXISTS idx_products_projects_project_id ON public.products_projects(project_id);
CREATE INDEX IF NOT EXISTS idx_products_projects_added_by ON public.products_projects(added_by);

-- ==================== 产品项目关系函数 ====================

-- 获取产品关联的所有项目ID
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

-- 获取项目关联的所有产品ID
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

-- 检查产品是否属于项目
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

-- ==================== 表注释 ====================

COMMENT ON TABLE public.product_categories IS '产品分类表，支持多级分类结构';
COMMENT ON COLUMN public.product_categories.parent_id IS '父分类ID，支持分类层级结构';
COMMENT ON COLUMN public.product_categories.sort_order IS '排序顺序，用于分类显示排序';

COMMENT ON TABLE public.products IS '产品表，包含完整的产品信息和AI智能处理能力';
COMMENT ON COLUMN public.products.sku IS '产品SKU，系统内唯一标识';
COMMENT ON COLUMN public.products.part_number IS '零件号或型号，供应商提供的产品编号';
COMMENT ON COLUMN public.products.specs IS '产品规格参数，JSON格式存储';
COMMENT ON COLUMN public.products.moq IS '最小订货量（Minimum Order Quantity）';
COMMENT ON COLUMN public.products.tax_refund_rate IS '出口退税率，百分比';
COMMENT ON COLUMN public.products.hs_code IS '海关商品编码，用于报关';

-- AI处理相关字段注释
COMMENT ON COLUMN public.products.ai_status IS 'AI处理状态：none(未处理)、pending(待处理)、processing(处理中)、completed(已完成)、failed(处理失败)';
COMMENT ON COLUMN public.products.ai_result IS 'AI分析结果，包含数据质量评估、业务洞察等，JSON格式';
COMMENT ON COLUMN public.products.excel_sheets IS 'Excel工作表信息，记录来源Excel的结构信息';
COMMENT ON COLUMN public.products.excel_rows IS 'Excel表格行数';
COMMENT ON COLUMN public.products.excel_columns IS 'Excel表格列数';
COMMENT ON COLUMN public.products.excel_has_headers IS '是否包含表头，用于数据解析';
COMMENT ON COLUMN public.products.extraction_metadata IS '文档提取元数据，包含提取方法、来源文档、置信度等信息';

COMMENT ON TABLE public.products_projects IS '产品项目多对多关联表，一个产品可以属于多个项目';
COMMENT ON COLUMN public.products_projects.added_by IS '添加此关联的用户';
COMMENT ON COLUMN public.products_projects.added_at IS '添加时间';
COMMENT ON COLUMN public.products_projects.notes IS '关联备注（可选）';
