-- 修复 cost_budgets 表的 project_id 类型不匹配问题
-- projects.id 是 TEXT 类型，但 cost_budgets.project_id 是 UUID 类型

-- 1. 先删除所有依赖的视图
DROP VIEW IF EXISTS v_cost_budget_summary CASCADE;
DROP VIEW IF EXISTS v_cost_budget_details CASCADE;
DROP VIEW IF EXISTS v_project_cost_analysis CASCADE;

-- 2. 删除现有的外键约束（如果存在）
ALTER TABLE cost_budgets 
DROP CONSTRAINT IF EXISTS cost_budgets_project_id_fkey;

-- 3. 修改 project_id 列的类型从 UUID 改为 TEXT
ALTER TABLE cost_budgets 
ALTER COLUMN project_id TYPE TEXT USING project_id::TEXT;

-- 4. 重新添加外键约束
ALTER TABLE cost_budgets
ADD CONSTRAINT cost_budgets_project_id_fkey 
FOREIGN KEY (project_id) 
REFERENCES projects(id) 
ON DELETE CASCADE;

-- 5. 重新创建视图（如果需要的话）
-- 注意：原视图定义需要从19_cost_budget_system.sql中复制
CREATE OR REPLACE VIEW v_cost_budget_summary AS
SELECT 
    cb.id AS budget_id,
    cb.project_id,
    p.project_number,
    p.name AS project_name,
    cb.version,
    cb.status,
    cb.incoterm,
    cb.total_cost,
    cb.total_cost_cny,
    COUNT(cbi.id) AS item_count,
    SUM(CASE WHEN cbi.is_actual THEN cbi.amount_cny ELSE 0 END) AS actual_cost,
    cb.created_at,
    cb.updated_at
FROM cost_budgets cb
LEFT JOIN projects p ON p.id = cb.project_id
LEFT JOIN cost_budget_items cbi ON cbi.budget_id = cb.id
GROUP BY cb.id, p.project_number, p.name;

COMMENT ON COLUMN cost_budgets.project_id IS '项目ID（TEXT类型，匹配projects.id）';
