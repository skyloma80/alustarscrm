-- ==================== 扩展 RFQ 表结构 ====================
-- 添加新字段以支持完整的RFQ功能

-- 扩展 rfq_records 表，添加缺失的字段
ALTER TABLE public.rfq_records 
ADD COLUMN IF NOT EXISTS issue_date DATE DEFAULT CURRENT_DATE,
ADD COLUMN IF NOT EXISTS response_deadline DATE,
ADD COLUMN IF NOT EXISTS required_by_date DATE,
ADD COLUMN IF NOT EXISTS special_instructions TEXT,
ADD COLUMN IF NOT EXISTS attachments TEXT[] DEFAULT '{}';

-- 添加状态字段的注释
COMMENT ON COLUMN public.rfq_records.status IS 'Draft | Sent | Responded | Closed | Cancelled';

-- 添加索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_rfq_records_project_id ON public.rfq_records(project_id);
CREATE INDEX IF NOT EXISTS idx_rfq_records_rfq_number ON public.rfq_records(rfq_number);
CREATE INDEX IF NOT EXISTS idx_rfq_records_status ON public.rfq_records(status);
CREATE INDEX IF NOT EXISTS idx_rfq_records_issue_date ON public.rfq_records(issue_date);

-- 添加 rfq_supplier_records 表的索引
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_rfq_id ON public.rfq_supplier_records(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_supplier_id ON public.rfq_supplier_records(supplier_id);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_send_status ON public.rfq_supplier_records(send_status);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_reply_status ON public.rfq_supplier_records(reply_status);
