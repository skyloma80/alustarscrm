-- =====================================================
-- 创建RFQ供应商记录表（替代旧的 rfq_supplier_records）
-- 创建时间: 2024-11-19
-- 说明: 记录RFQ发送给哪些供应商，以及发送状态
-- =====================================================

-- 1. 创建RFQ供应商表
-- =====================================================
CREATE TABLE IF NOT EXISTS public.rfq_suppliers (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    
    -- 关联信息
    rfq_id TEXT NOT NULL REFERENCES public.rfqs(id) ON DELETE CASCADE,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    
    -- 发送状态
    sent_at TIMESTAMPTZ,
    sent_to_email TEXT,
    send_status TEXT DEFAULT 'pending' CHECK (send_status IN (
        'pending',      -- 待发送
        'sent',         -- 已发送
        'failed',       -- 发送失败
        'bounced'       -- 邮件退回
    )),
    
    -- 回复状态
    replied_at TIMESTAMPTZ,
    reply_status TEXT DEFAULT 'pending' CHECK (reply_status IN (
        'pending',      -- 等待回复
        'replied',      -- 已回复
        'declined',     -- 拒绝报价
        'expired'       -- 已过期
    )),
    
    -- 备注
    notes TEXT,
    
    -- 审计字段
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- 唯一约束：一个RFQ只能向同一供应商发送一次
    UNIQUE(rfq_id, supplier_id)
);

-- 2. 索引
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_rfq_id ON public.rfq_suppliers(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_supplier_id ON public.rfq_suppliers(supplier_id);
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_send_status ON public.rfq_suppliers(send_status);
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_reply_status ON public.rfq_suppliers(reply_status);
CREATE INDEX IF NOT EXISTS idx_rfq_suppliers_sent_at ON public.rfq_suppliers(sent_at DESC);

-- 3. 触发器 - 自动更新 updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_rfq_suppliers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_rfq_suppliers_updated_at
    BEFORE UPDATE ON public.rfq_suppliers
    FOR EACH ROW
    EXECUTE FUNCTION update_rfq_suppliers_updated_at();

-- 4. RLS策略
-- =====================================================
ALTER TABLE public.rfq_suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view rfq suppliers"
ON public.rfq_suppliers FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage rfq suppliers"
ON public.rfq_suppliers FOR ALL
USING (auth.role() = 'authenticated');

-- 5. 注释
-- =====================================================
COMMENT ON TABLE public.rfq_suppliers IS 'RFQ发送给供应商的记录表（替代旧的rfq_supplier_records）';
COMMENT ON COLUMN public.rfq_suppliers.send_status IS '发送状态：pending(待发送), sent(已发送), failed(失败), bounced(退回)';
COMMENT ON COLUMN public.rfq_suppliers.reply_status IS '回复状态：pending(等待), replied(已回复), declined(拒绝), expired(过期)';
