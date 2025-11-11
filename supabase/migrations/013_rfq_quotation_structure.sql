-- ==================== RFQ 供应商报价结构定义 ====================
-- 定义 rfq_supplier_records.quotation JSONB 字段的标准结构
-- 用于存储供应商的详细报价信息

-- quotation JSONB 结构说明：
-- {
--   "total_price": 14900.00,           -- 总价
--   "currency": "USD",                  -- 币种
--   "lead_time_days": 20,              -- 交货期（天数）
--   "payment_terms": "Net 45",         -- 付款条件
--   "shipping_terms": "CIF Los Angeles", -- 运输条款
--   "incoterm": "CIF",                 -- 国际贸易术语
--   "port_of_loading": "Shanghai",     -- 装货港
--   "port_of_destination": "Los Angeles", -- 目的港
--   "validity_days": 30,               -- 报价有效期（天数）
--   "items": [                         -- 产品项明细
--     {
--       "rfq_item_id": "item-uuid",    -- 对应RFQ中的产品ID
--       "product_name": "Aluminum Rod",
--       "sku": "ALU-ROD-001",
--       "quantity": 5000,
--       "unit": "pcs",
--       "unit_price": 2.45,            -- 单价
--       "total_price": 12250.00,       -- 小计
--       "lead_time_days": 15,          -- 单个产品交货期
--       "specifications": {},          -- 产品规格
--       "notes": "Premium quality"     -- 备注
--     }
--   ],
--   "additional_costs": [              -- 额外费用
--     {
--       "type": "Packaging",
--       "amount": 500.00,
--       "description": "Special packaging"
--     }
--   ],
--   "notes": "Bulk discount applied",  -- 整体备注
--   "contact_person": "John Doe",      -- 联系人
--   "contact_email": "john@supplier.com",
--   "contact_phone": "+1-234-567-8900"
-- }

-- 添加注释说明quotation字段结构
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

-- 添加索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_rfq_supplier_quotation 
ON public.rfq_supplier_records USING GIN (quotation);

-- 添加函数：检查RFQ是否有供应商报价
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

-- 添加函数：获取RFQ的最低报价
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

-- 添加函数：获取RFQ的所有报价统计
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
