-- 优化项目列表搜索性能
-- 添加全文搜索索引和三元组索引

-- 1. 添加三元组索引（支持快速模糊搜索）
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. 为常用搜索字段创建三元组索引
CREATE INDEX IF NOT EXISTS idx_projects_name_trgm 
ON projects USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_projects_customer_name_trgm 
ON projects USING gin (customer_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_projects_project_number_trgm 
ON projects USING gin (project_number gin_trgm_ops);

-- 3. 创建复合索引用于排序和筛选
CREATE INDEX IF NOT EXISTS idx_projects_status_created_at 
ON projects (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_projects_stage_created_at 
ON projects (stage, created_at DESC);

-- 4. 添加注释
COMMENT ON INDEX idx_projects_name_trgm IS '项目名称三元组索引，优化模糊搜索性能';
COMMENT ON INDEX idx_projects_customer_name_trgm IS '客户名称三元组索引，优化模糊搜索性能';
COMMENT ON INDEX idx_projects_project_number_trgm IS '项目编号三元组索引，优化模糊搜索性能';
