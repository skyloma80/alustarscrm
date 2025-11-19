-- =====================================================
-- 删除旧的RFQ表，统一使用新的RFQ系统
-- 创建时间: 2024-11-19
-- 说明: 删除 rfq_records 和 rfq_supplier_records 旧表
--       统一使用 rfqs、rfq_items、rfq_quotations 新表
-- =====================================================

-- 1. 删除所有引用旧表的外键约束
-- =====================================================

-- rfq_quotations 表的旧外键
ALTER TABLE public.rfq_quotations
DROP CONSTRAINT IF EXISTS rfq_quotations_rfq_id_fkey;

-- products_projects 表的旧外键
ALTER TABLE public.products_projects
DROP CONSTRAINT IF EXISTS products_projects_rfq_id_fkey;

-- 2. 删除旧的触发器和函数
-- =====================================================

-- 删除成本同步触发器（注意：触发器名和函数名不同）
DROP TRIGGER IF EXISTS trigger_sync_cost_from_selection ON public.rfq_product_selections;
DROP TRIGGER IF EXISTS trigger_sync_cost_from_rfq_selection ON public.rfq_product_selections;
DROP FUNCTION IF EXISTS sync_cost_from_rfq_selection() CASCADE;

-- 删除旧的RFQ业务函数
DROP FUNCTION IF EXISTS has_quotations(TEXT);
DROP FUNCTION IF EXISTS get_rfq_quotation_summary(TEXT);
DROP FUNCTION IF EXISTS get_rfq_price_stats(TEXT);

-- 3. 删除旧表
-- =====================================================

-- 先删除子表
DROP TABLE IF EXISTS public.rfq_supplier_records CASCADE;

-- 再删除主表
DROP TABLE IF EXISTS public.rfq_records CASCADE;

COMMENT ON DATABASE postgres IS '已删除旧的RFQ表结构（rfq_records, rfq_supplier_records）';

-- 4. 更新 rfq_quotations 表
-- =====================================================

-- 删除旧的 rfq_id 列
ALTER TABLE public.rfq_quotations
DROP COLUMN IF EXISTS rfq_id;

-- 将 rfq_new_id 重命名为 rfq_id
ALTER TABLE public.rfq_quotations
RENAME COLUMN rfq_new_id TO rfq_id;

-- 添加外键约束
ALTER TABLE public.rfq_quotations
ADD CONSTRAINT rfq_quotations_rfq_id_fkey 
FOREIGN KEY (rfq_id) REFERENCES public.rfqs(id) ON DELETE CASCADE;

-- 添加NOT NULL约束
ALTER TABLE public.rfq_quotations
ALTER COLUMN rfq_id SET NOT NULL;

-- 更新注释
COMMENT ON COLUMN public.rfq_quotations.rfq_id IS 'RFQ表的外键（rfqs）';

-- 5. 更新 products_projects 表
-- =====================================================

-- 删除旧的 rfq_id 列（它引用的是 rfq_records）
ALTER TABLE public.products_projects
DROP COLUMN IF EXISTS rfq_id;

-- 6. 重建 rfq_product_selections 表的触发器
-- =====================================================

CREATE OR REPLACE FUNCTION sync_cost_from_rfq_selection()
RETURNS TRIGGER AS $$
DECLARE
    v_project_id TEXT;
    v_supplier_name TEXT;
    v_rfq_number TEXT;
BEGIN
    -- 获取项目ID和供应商名称（从新表 rfqs）
    SELECT rfq.project_id, rfq.rfq_number, s.name
    INTO v_project_id, v_rfq_number, v_supplier_name
    FROM rfqs rfq
    LEFT JOIN suppliers s ON NEW.selected_supplier_id = s.id
    WHERE rfq.id = NEW.rfq_id;

    -- 如果产品已关联到项目，更新成本信息
    IF v_project_id IS NOT NULL AND NEW.product_id IS NOT NULL THEN
        -- 更新或插入 products_projects 记录
        INSERT INTO products_projects (
            product_id,
            project_id,
            selected_quotation_item_id,
            selected_supplier_id,
            estimated_cost,
            cost_source,
            cost_updated_at,
            cost_notes
        ) VALUES (
            NEW.product_id,
            v_project_id,
            NEW.selected_quotation_item_id,
            NEW.selected_supplier_id,
            NEW.unit_price,
            'rfq_quotation',
            NOW(),
            format('从RFQ %s 的供应商 %s 报价中选择', v_rfq_number, v_supplier_name)
        )
        ON CONFLICT (product_id, project_id)
        DO UPDATE SET
            selected_quotation_item_id = NEW.selected_quotation_item_id,
            selected_supplier_id = NEW.selected_supplier_id,
            estimated_cost = NEW.unit_price,
            cost_source = 'rfq_quotation',
            cost_updated_at = NOW(),
            cost_notes = format('从RFQ %s 的供应商 %s 报价中选择', v_rfq_number, v_supplier_name);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器
DROP TRIGGER IF EXISTS trigger_sync_cost_from_rfq_selection ON public.rfq_product_selections;
CREATE TRIGGER trigger_sync_cost_from_rfq_selection
    AFTER INSERT OR UPDATE ON public.rfq_product_selections
    FOR EACH ROW
    EXECUTE FUNCTION sync_cost_from_rfq_selection();

COMMENT ON FUNCTION sync_cost_from_rfq_selection IS '同步RFQ产品选择到项目产品成本（使用新的rfqs表）';

-- 7. 创建新的RFQ业务函数（使用新表）
-- =====================================================

-- 检查RFQ是否有报价
CREATE OR REPLACE FUNCTION has_quotations(rfq_id_param TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.rfq_quotations 
    WHERE rfq_id = rfq_id_param 
      AND status IN ('submitted', 'accepted')
  );
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION has_quotations IS '检查指定RFQ是否有已提交的报价（使用新的rfq_quotations表）';

-- 获取RFQ报价汇总
CREATE OR REPLACE FUNCTION get_rfq_quotation_summary(rfq_id_param TEXT)
RETURNS TABLE (
  supplier_id TEXT,
  supplier_name TEXT,
  total_amount NUMERIC,
  currency TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    q.supplier_id,
    s.name as supplier_name,
    q.total_amount,
    q.currency
  FROM public.rfq_quotations q
  JOIN public.suppliers s ON s.id = q.supplier_id
  WHERE q.rfq_id = rfq_id_param
    AND q.status IN ('submitted', 'accepted')
  ORDER BY q.total_amount ASC;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_rfq_quotation_summary IS '获取RFQ的报价汇总（使用新的rfq_quotations表）';

-- 获取RFQ价格统计
CREATE OR REPLACE FUNCTION get_rfq_price_stats(rfq_id_param TEXT)
RETURNS TABLE (
  min_price NUMERIC,
  avg_price NUMERIC,
  max_price NUMERIC,
  currency TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    MIN(total_amount) as min_price,
    AVG(total_amount) as avg_price,
    MAX(total_amount) as max_price,
    MAX(currency) as currency
  FROM public.rfq_quotations
  WHERE rfq_id = rfq_id_param
    AND status IN ('submitted', 'accepted');
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_rfq_price_stats IS '获取RFQ的价格统计（使用新的rfq_quotations表）';

-- 8. 索引优化
-- =====================================================

-- 确保 rfq_quotations 的索引正确
CREATE INDEX IF NOT EXISTS idx_rfq_quotations_rfq_id ON public.rfq_quotations(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_quotations_status ON public.rfq_quotations(status);

-- 9. 权限和安全
-- =====================================================

-- RFQ quotations 表的 RLS 策略
DROP POLICY IF EXISTS "Users can view their organization's quotations" ON public.rfq_quotations;
CREATE POLICY "Users can view their organization's quotations"
ON public.rfq_quotations FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.rfqs
        WHERE rfqs.id = rfq_quotations.rfq_id
    )
);

DROP POLICY IF EXISTS "Users can manage quotations" ON public.rfq_quotations;
CREATE POLICY "Users can manage quotations"
ON public.rfq_quotations FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.rfqs
        WHERE rfqs.id = rfq_quotations.rfq_id
    )
);

-- =====================================================
-- 迁移完成总结
-- =====================================================

COMMENT ON DATABASE postgres IS '
RFQ表结构迁移完成：
- ✅ 删除旧表: rfq_records, rfq_supplier_records
- ✅ 统一使用新表: rfqs, rfq_items, rfq_quotations
- ✅ 更新所有外键约束
- ✅ 重建触发器和业务函数
- ✅ 更新RLS安全策略
';
