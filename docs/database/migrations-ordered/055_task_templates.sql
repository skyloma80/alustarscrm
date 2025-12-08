-- =====================================================
-- 任务模板表
-- 说明: 定义自动生成任务的规则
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

-- 触发器：自动更新 updated_at
CREATE TRIGGER task_templates_updated_at
BEFORE UPDATE ON task_templates
FOR EACH ROW
EXECUTE FUNCTION update_tasks_updated_at();

-- 插入默认任务模板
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

-- RLS 策略
ALTER TABLE task_templates ENABLE ROW LEVEL SECURITY;

-- 允许所有认证用户查看和管理任务模板
CREATE POLICY task_templates_all_access ON task_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);
