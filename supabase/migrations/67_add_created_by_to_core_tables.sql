-- =====================================================
-- Migration: 66
-- Description: 统一核心业务表的 created_by 字段
-- Created: 2025-12-08
-- =====================================================

-- 策略：统一所有表使用 created_by 字段名
-- 1. quotations: prepared_by → created_by (重命名)
-- 2. leads: owner_id → created_by (重命名)
-- 3. suppliers: 添加 created_by
-- 4. products: 添加 created_by

-- ==========================================
-- 1. quotations 表 - 重命名 prepared_by 为 created_by
-- ==========================================

-- 重命名列
ALTER TABLE quotations RENAME COLUMN prepared_by TO created_by;

-- 更新注释
COMMENT ON COLUMN quotations.created_by IS '创建人用户ID（原 prepared_by）';

-- 重命名外键约束
ALTER TABLE quotations DROP CONSTRAINT IF EXISTS quotations_prepared_by_fkey;
ALTER TABLE quotations ADD CONSTRAINT quotations_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);

-- 重命名索引
DROP INDEX IF EXISTS idx_quotations_prepared_by;
CREATE INDEX idx_quotations_created_by ON quotations(created_by);

-- ==========================================
-- 2. leads 表 - 重命名 owner_id 为 created_by
-- ==========================================

-- 重命名列
ALTER TABLE leads RENAME COLUMN owner_id TO created_by;

-- 更新注释
COMMENT ON COLUMN leads.created_by IS '创建人用户ID（原 owner_id）';

-- 重命名外键约束
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_owner_id_fkey;
ALTER TABLE leads ADD CONSTRAINT leads_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);

-- 重命名索引
DROP INDEX IF EXISTS idx_leads_owner_id;
CREATE INDEX idx_leads_created_by ON leads(created_by);

-- ==========================================
-- 3. suppliers 表 - 添加 created_by
-- ==========================================

ALTER TABLE suppliers 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

COMMENT ON COLUMN suppliers.created_by IS '创建人用户ID';

CREATE INDEX IF NOT EXISTS idx_suppliers_created_by ON suppliers(created_by);

-- ==========================================
-- 4. products 表 - 添加 created_by
-- ==========================================

ALTER TABLE products 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

COMMENT ON COLUMN products.created_by IS '创建人用户ID';

CREATE INDEX IF NOT EXISTS idx_products_created_by ON products(created_by);

-- ==========================================
-- 说明
-- ==========================================
-- 现在所有核心业务表都统一使用 created_by 字段：
-- ✅ quotations.created_by (重命名自 prepared_by)
-- ✅ leads.created_by (重命名自 owner_id)
-- ✅ suppliers.created_by (新添加)
-- ✅ products.created_by (新添加)
-- ✅ projects.created_by (已存在)
-- ✅ orders.created_by (已存在)
-- ✅ rfqs.created_by (已存在)
-- ✅ purchase_orders.created_by (已存在)
-- ✅ customers.created_by (已存在)
-- ✅ tasks.created_by (已存在)
