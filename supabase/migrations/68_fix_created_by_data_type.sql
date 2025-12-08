-- =====================================================
-- Migration: 68
-- Description: 修复 created_by 字段数据类型不一致问题
-- Created: 2025-12-08
-- =====================================================

-- 问题：5个表的 created_by 使用了 TEXT 类型，应该使用 UUID
-- 1. tasks
-- 2. invoices
-- 3. customs_clearance
-- 4. shipments
-- 5. order_payments

-- ==========================================
-- 1. tasks 表 - TEXT → UUID
-- ==========================================

-- 修改字段类型（USING 子句处理转换）
ALTER TABLE tasks 
ALTER COLUMN created_by TYPE UUID USING created_by::uuid;

-- 添加外键约束
ALTER TABLE tasks ADD CONSTRAINT tasks_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);

-- ==========================================
-- 2. invoices 表 - TEXT → UUID
-- ==========================================

-- 修改字段类型
ALTER TABLE invoices 
ALTER COLUMN created_by TYPE UUID USING created_by::uuid;

-- 添加外键约束
ALTER TABLE invoices ADD CONSTRAINT invoices_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_invoices_created_by ON invoices(created_by);

-- ==========================================
-- 3. customs_clearance 表 - TEXT → UUID
-- ==========================================

-- 修改字段类型
ALTER TABLE customs_clearance 
ALTER COLUMN created_by TYPE UUID USING created_by::uuid;

-- 添加外键约束
ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_customs_clearance_created_by ON customs_clearance(created_by);

-- ==========================================
-- 4. shipments 表 - TEXT → UUID
-- ==========================================

-- 修改字段类型
ALTER TABLE shipments 
ALTER COLUMN created_by TYPE UUID USING created_by::uuid;

-- 添加外键约束
ALTER TABLE shipments ADD CONSTRAINT shipments_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_shipments_created_by ON shipments(created_by);

-- ==========================================
-- 5. order_payments 表 - TEXT → UUID
-- ==========================================

-- 修改字段类型
ALTER TABLE order_payments 
ALTER COLUMN created_by TYPE UUID USING created_by::uuid;

-- 添加外键约束
ALTER TABLE order_payments ADD CONSTRAINT order_payments_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_order_payments_created_by ON order_payments(created_by);

-- ==========================================
-- 说明
-- ==========================================
-- 现在所有表的 created_by 都统一使用 UUID 类型：
-- ✅ tasks.created_by (TEXT → UUID)
-- ✅ invoices.created_by (TEXT → UUID)
-- ✅ customs_clearance.created_by (TEXT → UUID)
-- ✅ shipments.created_by (TEXT → UUID)
-- ✅ order_payments.created_by (TEXT → UUID)
-- 
-- 所有字段都引用 auth.users(id) 并创建了索引
