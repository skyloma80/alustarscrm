-- =====================================================
-- 任务管理系统
-- 创建时间: 2025-12-08
-- 说明: 自动根据订单/项目节点生成任务提醒
-- =====================================================

-- 1. 创建任务表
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
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_tasks_ref_type_id ON tasks(ref_type, ref_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_tasks_created_at ON tasks(created_at DESC);

-- 注释
COMMENT ON TABLE tasks IS '任务管理表，支持手动创建和自动生成';
COMMENT ON COLUMN tasks.task_type IS '任务类型';
COMMENT ON COLUMN tasks.priority IS '优先级：low=低, medium=中, high=高, urgent=紧急';
COMMENT ON COLUMN tasks.status IS '状态：pending=待处理, in_progress=进行中, completed=已完成, cancelled=已取消, overdue=已逾期';
COMMENT ON COLUMN tasks.auto_generated IS '是否自动生成的任务';
COMMENT ON COLUMN tasks.generation_rule IS '任务生成规则标识';


-- 2. 创建任务模板表（可选）
-- =====================================================
CREATE TABLE IF NOT EXISTS task_templates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  
  -- 模板信息
  name TEXT NOT NULL,
  description TEXT,
  task_type TEXT NOT NULL,
  
  -- 触发条件
  trigger_event TEXT NOT NULL,  -- order_status_change, payment_due_soon, etc.
  trigger_condition JSONB,  -- 触发条件配置
  
  -- 任务配置
  title_template TEXT NOT NULL,  -- 标题模板（支持变量：{order_number}, {customer_name}等）
  description_template TEXT,
  priority TEXT DEFAULT 'medium',
  due_days INTEGER,  -- 多少天后到期（相对于触发时间）
  
  -- 状态
  is_active BOOLEAN DEFAULT true,
  
  -- 审计字段
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE task_templates IS '任务模板表，定义自动生成任务的规则';


-- 3. 创建触发器：自动更新 updated_at
-- =====================================================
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

CREATE TRIGGER task_templates_updated_at
BEFORE UPDATE ON task_templates
FOR EACH ROW
EXECUTE FUNCTION update_tasks_updated_at();


-- 4. 创建触发器：自动标记逾期任务
-- =====================================================
CREATE OR REPLACE FUNCTION mark_overdue_tasks()
RETURNS TRIGGER AS $$
BEGIN
  -- 更新逾期任务状态
  UPDATE tasks
  SET status = 'overdue'
  WHERE status = 'pending'
    AND due_date < CURRENT_DATE;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- 每天自动执行一次（通过API调用或Cron触发）


-- 5. 插入默认任务模板
-- =====================================================
INSERT INTO task_templates (id, name, task_type, trigger_event, title_template, description_template, priority, due_days, is_active)
VALUES
  -- 订单相关任务
  (gen_random_uuid()::TEXT, '安排供应商采购', 'procurement_arrange', 'order_status_to_procurement', 
   '订单 {order_number} 需要安排采购', '客户订单已确认，请尽快联系供应商安排采购。', 'high', 1, true),
  
  (gen_random_uuid()::TEXT, '安排发货物流', 'shipping_arrange', 'order_status_to_ready_to_ship', 
   '订单 {order_number} 需要安排发货', '货物已到齐，请安排物流发货。', 'high', 2, true),
  
  (gen_random_uuid()::TEXT, '物流追踪', 'logistics_tracking', 'order_status_to_shipped', 
   '订单 {order_number} 物流追踪', '货物已发出，请跟踪物流状态并及时更新客户。', 'medium', 3, true),
  
  (gen_random_uuid()::TEXT, '客户签收确认', 'customer_confirm', 'order_status_to_delivered', 
   '订单 {order_number} 等待客户签收确认', '货物已送达，请确认客户签收情况。', 'medium', 1, true),
  
  (gen_random_uuid()::TEXT, '客户付款提醒', 'payment_reminder', 'order_payment_due_soon', 
   '订单 {order_number} 付款即将到期', '请提醒客户在 {due_date} 前完成付款。', 'high', 0, true),
  
  -- 采购订单相关任务
  (gen_random_uuid()::TEXT, '发送PO给供应商', 'supplier_follow_up', 'po_created', 
   '发送采购订单 {po_number} 给供应商', '请将采购订单发送给供应商并确认接收。', 'high', 1, true),
  
  (gen_random_uuid()::TEXT, '供应商交货跟进', 'supplier_follow_up', 'po_delivery_due_soon', 
   '采购订单 {po_number} 交货日期临近', '请跟进供应商交货准备情况。', 'high', 0, true),
  
  (gen_random_uuid()::TEXT, '供应商付款安排', 'payment_reminder', 'po_payment_due_soon', 
   '采购订单 {po_number} 付款即将到期', '请安排向供应商付款。', 'high', 0, true),
  
  -- 项目相关任务
  (gen_random_uuid()::TEXT, '收集客户需求', 'project_follow_up', 'project_created', 
   '新项目 {project_name} - 收集客户需求', '请与客户沟通，收集详细需求并记录到系统。', 'medium', 3, true),
  
  (gen_random_uuid()::TEXT, '项目进度跟进', 'project_follow_up', 'project_inactive', 
   '项目 {project_name} 需要跟进', '项目已长时间无更新，请跟进最新进展。', 'low', 0, true)
  
ON CONFLICT DO NOTHING;


-- 6. RLS 策略
-- =====================================================
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_templates ENABLE ROW LEVEL SECURITY;

-- 允许所有认证用户查看和管理任务
CREATE POLICY tasks_all_access ON tasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY task_templates_all_access ON task_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);


-- =====================================================
-- 迁移完成说明
-- =====================================================
-- 1. 创建了 tasks 表用于存储任务
-- 2. 创建了 task_templates 表用于定义自动生成规则
-- 3. 插入了10个默认任务模板
-- 4. 创建了自动更新触发器
-- 5. 创建了逾期任务标记函数
-- 6. 配置了 RLS 策略
