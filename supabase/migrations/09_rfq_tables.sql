-- ==================== RFQ管理表 ====================
-- 生成时间：2025-11-13
-- 包含：RFQ记录、RFQ供应商记录表（整合011迁移扩展）
-- 无ALTER操作，纯净建表SQL

-- ==================== RFQ记录表 ====================

CREATE TABLE IF NOT EXISTS public.rfq_records (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    rfq_number TEXT NOT NULL UNIQUE,
    sent_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    items JSONB NOT NULL, -- RFQ项目明细
    documents JSONB, -- 相关文档
    
    -- 贸易条款
    currency TEXT DEFAULT 'USD',
    incoterm TEXT,
    port_of_loading TEXT,
    port_of_destination TEXT,
    
    -- 状态管理
    status TEXT DEFAULT 'Sent', -- Draft, Sent, Responded, Closed, Cancelled
    notes TEXT,
    
    -- 扩展字段（来自011_extend_rfq_tables.sql）
    issue_date DATE DEFAULT CURRENT_DATE, -- 发布日期
    response_deadline DATE, -- 响应截止日期
    required_by_date DATE, -- 需求日期
    special_instructions TEXT, -- 特殊说明
    attachments TEXT[] DEFAULT '{}', -- 附件数组
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== RFQ供应商记录表 ====================

CREATE TABLE IF NOT EXISTS public.rfq_supplier_records (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    rfq_id TEXT NOT NULL REFERENCES public.rfq_records(id) ON DELETE CASCADE,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    
    -- 发送状态
    send_status TEXT DEFAULT 'Pending', -- Pending, Sent, Failed
    sent_at TIMESTAMPTZ,
    send_method TEXT DEFAULT 'Email', -- Email, Portal, Manual
    
    -- 回复状态
    reply_status TEXT DEFAULT 'Pending', -- Pending, Replied, Declined, No_Response
    replied_at TIMESTAMPTZ,
    
    -- 报价信息（JSONB结构详见013_rfq_quotation_structure.sql注释）
    quotation JSONB, -- 供应商报价详细信息
    
    -- 跟进信息
    follow_up_count INTEGER DEFAULT 0, -- 跟进次数
    last_follow_up_at TIMESTAMPTZ, -- 最后跟进时间
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- RFQ记录表索引（来自011迁移）
CREATE INDEX IF NOT EXISTS idx_rfq_records_project_id ON public.rfq_records(project_id);
CREATE INDEX IF NOT EXISTS idx_rfq_records_rfq_number ON public.rfq_records(rfq_number);
CREATE INDEX IF NOT EXISTS idx_rfq_records_status ON public.rfq_records(status);
CREATE INDEX IF NOT EXISTS idx_rfq_records_issue_date ON public.rfq_records(issue_date);
CREATE INDEX IF NOT EXISTS idx_rfq_records_sent_by ON public.rfq_records(sent_by);
CREATE INDEX IF NOT EXISTS idx_rfq_records_sent_at ON public.rfq_records(sent_at DESC);

-- RFQ供应商记录表索引（来自011迁移）
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_rfq_id ON public.rfq_supplier_records(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_supplier_id ON public.rfq_supplier_records(supplier_id);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_send_status ON public.rfq_supplier_records(send_status);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_records_reply_status ON public.rfq_supplier_records(reply_status);

-- JSONB字段索引
CREATE INDEX IF NOT EXISTS idx_rfq_records_items ON public.rfq_records USING gin(items);
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_quotation ON public.rfq_supplier_records USING gin(quotation);

-- ==================== RFQ业务函数 ====================

-- 检查RFQ是否有供应商报价
CREATE OR REPLACE FUNCTION public.rfq_has_quotations(rfq_id_param TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.rfq_supplier_records 
    WHERE rfq_id = rfq_id_param 
      AND quotation IS NOT NULL 
      AND reply_status = 'Replied'
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 获取RFQ的最低报价
CREATE OR REPLACE FUNCTION public.get_lowest_quotation(rfq_id_param TEXT)
RETURNS TABLE (
  supplier_id TEXT,
  supplier_name TEXT,
  total_price NUMERIC,
  currency TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rsr.supplier_id,
    s.name as supplier_name,
    (rsr.quotation->>'total_price')::NUMERIC as total_price,
    rsr.quotation->>'currency' as currency
  FROM public.rfq_supplier_records rsr
  JOIN public.suppliers s ON s.id = rsr.supplier_id
  WHERE rsr.rfq_id = rfq_id_param
    AND rsr.quotation IS NOT NULL
    AND rsr.reply_status = 'Replied'
  ORDER BY (rsr.quotation->>'total_price')::NUMERIC ASC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql STABLE;

-- 获取RFQ的所有报价统计
CREATE OR REPLACE FUNCTION public.get_rfq_quotation_stats(rfq_id_param TEXT)
RETURNS TABLE (
  total_suppliers INTEGER,
  replied_count INTEGER,
  avg_price NUMERIC,
  min_price NUMERIC,
  max_price NUMERIC,
  currency TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_suppliers,
    COUNT(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL THEN 1 END)::INTEGER as replied_count,
    AVG(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as avg_price,
    MIN(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as min_price,
    MAX(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as max_price,
    MAX(quotation->>'currency') as currency
  FROM public.rfq_supplier_records
  WHERE rfq_id = rfq_id_param;
END;
$$ LANGUAGE plpgsql STABLE;

-- ==================== 表注释 ====================

COMMENT ON TABLE public.rfq_records IS 'RFQ发送记录表，管理询价全流程';
COMMENT ON COLUMN public.rfq_records.rfq_number IS 'RFQ编号，系统内唯一标识';
COMMENT ON COLUMN public.rfq_records.items IS 'RFQ项目明细，JSONB格式存储产品清单';
COMMENT ON COLUMN public.rfq_records.documents IS '相关文档信息，如规格书、图纸等';
COMMENT ON COLUMN public.rfq_records.status IS 'RFQ状态：Draft(草稿)、Sent(已发送)、Responded(已回复)、Closed(已关闭)、Cancelled(已取消)';

-- 扩展字段注释（来自011迁移）
COMMENT ON COLUMN public.rfq_records.issue_date IS '发布日期，RFQ正式发布给供应商的日期';
COMMENT ON COLUMN public.rfq_records.response_deadline IS '响应截止日期，要求供应商回复的最晚时间';
COMMENT ON COLUMN public.rfq_records.required_by_date IS '需求日期，客户要求的交货时间';
COMMENT ON COLUMN public.rfq_records.special_instructions IS '特殊说明，给供应商的特别要求或注意事项';
COMMENT ON COLUMN public.rfq_records.attachments IS '附件数组，存储相关文档的URL或文件路径';

COMMENT ON TABLE public.rfq_supplier_records IS 'RFQ供应商记录表，跟踪每个供应商的响应状态';
COMMENT ON COLUMN public.rfq_supplier_records.send_status IS '发送状态：Pending(待发送)、Sent(已发送)、Failed(发送失败)';
COMMENT ON COLUMN public.rfq_supplier_records.reply_status IS '回复状态：Pending(待回复)、Replied(已回复)、Declined(已拒绝)、No_Response(未回复)';
COMMENT ON COLUMN public.rfq_supplier_records.quotation IS '供应商报价信息，详细结构见013_rfq_quotation_structure.sql注释';
COMMENT ON COLUMN public.rfq_supplier_records.follow_up_count IS '跟进次数，记录催促供应商回复的次数';

-- quotation JSONB 结构说明（来自013迁移）
COMMENT ON COLUMN public.rfq_supplier_records.quotation IS 
'JSONB structure for supplier quotation:
{
  total_price: number,
  currency: string,
  lead_time_days: number,
  payment_terms: string,
  shipping_terms: string,
  incoterm: string,
  port_of_loading: string,
  port_of_destination: string,
  validity_days: number,
  items: [{
    rfq_item_id: string,
    product_name: string,
    sku: string,
    quantity: number,
    unit: string,
    unit_price: number,
    total_price: number,
    lead_time_days: number,
    specifications: object,
    notes: string
  }],
  additional_costs: [{
    type: string,
    amount: number,
    description: string
  }],
  notes: string,
  contact_person: string,
  contact_email: string,
  contact_phone: string
}';
