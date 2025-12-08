-- =====================================================
-- 任务表
-- 说明: 任务管理，支持手动创建和自动生成
-- =====================================================

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  
  -- 任务信息
  title TEXT NOT NULL,
  description TEXT,
  task_type TEXT NOT NULL CHECK (task_type IN (
    'order_follow_up',          -- 订单跟进
    'payment_reminder',         -- 付款提醒
    'procurement_arrange',      -- 采购安排
    'shipping_arrange',         -- 发货安排
    'logistics_tracking',       -- 物流追踪
    'customer_confirm',         -- 客户确认
    'supplier_follow_up',       -- 供应商跟进
    'project_follow_up',        -- 项目跟进
    'document_prepare',         -- 文档准备
    'custom'                    -- 自定义任务
  )),
  
  -- 优先级
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  
  -- 状态
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled', 'overdue')),
  
  -- 关联对象
  ref_type TEXT CHECK (ref_type IN ('order', 'purchase_order', 'project', 'quotation', 'rfq', 'invoice', 'shipment')),
  ref_id TEXT,  -- 关联对象ID
  ref_number TEXT,  -- 关联对象编号（如 ORD-2025-00001）
  
  -- 跳转URL
  action_url TEXT,  -- 快速跳转链接
  
  -- 时间
  due_date DATE,  -- 到期日期
  completed_at TIMESTAMPTZ,
  
  -- 负责人
  assigned_to TEXT,  -- 用户ID
  
  -- 自动生成标记
  auto_generated BOOLEAN DEFAULT false,
  generation_rule TEXT,  -- 生成规则（如：order_status_change, payment_due_soon）
  
  -- 备注
  notes TEXT,
  
  -- 审计字段
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 外键约束
ALTER TABLE tasks ADD CONSTRAINT tasks_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id);

-- 索引
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_tasks_ref_type_id ON tasks(ref_type, ref_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_tasks_created_by ON tasks(created_by);
CREATE INDEX idx_tasks_created_at ON tasks(created_at DESC);

-- 注释
COMMENT ON TABLE tasks IS '任务管理表，支持手动创建和自动生成';
COMMENT ON COLUMN tasks.task_type IS '任务类型';
COMMENT ON COLUMN tasks.priority IS '优先级：low=低, medium=中, high=高, urgent=紧急';
COMMENT ON COLUMN tasks.status IS '状态：pending=待处理, in_progress=进行中, completed=已完成, cancelled=已取消, overdue=已逾期';
COMMENT ON COLUMN tasks.auto_generated IS '是否自动生成的任务';
COMMENT ON COLUMN tasks.generation_rule IS '任务生成规则标识';

-- 触发器：自动更新 updated_at
CREATE OR REPLACE FUNCTION update_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tasks_updated_at
BEFORE UPDATE ON tasks
FOR EACH ROW
EXECUTE FUNCTION update_tasks_updated_at();

-- RLS 策略
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- 允许所有认证用户查看和管理任务
CREATE POLICY tasks_all_access ON tasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
