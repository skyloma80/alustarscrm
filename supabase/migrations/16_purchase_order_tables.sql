-- ==================== 采购订单管理表 ====================
-- 生成时间：2025-01-XX
-- 包含：采购订单表、采购订单明细表
-- 无ALTER操作，纯净建表SQL

-- ==================== 采购订单表 ====================

CREATE TABLE IF NOT EXISTS public.purchase_orders (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    po_number TEXT NOT NULL UNIQUE,
    
    -- 关联信息
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
    supplier_id TEXT NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    
    -- 订单日期和交货日期
    order_date TIMESTAMPTZ DEFAULT NOW(),
    expected_delivery_date TIMESTAMPTZ,
    
    -- 买方信息（存储为JSON）
    buyer_details JSONB,
    
    -- 供应商信息（冗余存储，便于查询）
    supplier_name TEXT NOT NULL,
    supplier_address JSONB,
    supplier_contact TEXT,
    
    -- 金额信息
    subtotal DECIMAL(15, 2) DEFAULT 0,
    tax_rate DECIMAL(5, 2) DEFAULT 0, -- 税率百分比（如 10 表示 10%）
    tax_amount DECIMAL(15, 2) DEFAULT 0,
    grand_total DECIMAL(15, 2) DEFAULT 0,
    
    -- 状态
    status TEXT DEFAULT 'Draft', -- Draft, Sent, Confirmed, Processing, Shipped, Delivered, Completed, Cancelled
    
    -- 备注
    notes TEXT,
    
    -- 创建者和时间
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 采购订单明细表 ====================

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    purchase_order_id TEXT NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
    
    -- 产品信息
    product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL, -- 可选关联到产品表
    product_name TEXT NOT NULL,
    sku TEXT,
    
    -- 数量和信息
    quantity INTEGER NOT NULL DEFAULT 1,
    unit TEXT DEFAULT 'pcs',
    unit_cost DECIMAL(15, 2) NOT NULL,
    total DECIMAL(15, 2) NOT NULL,
    
    -- 备注
    notes TEXT,
    
    -- 排序
    sort_order INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 采购订单表索引
CREATE INDEX IF NOT EXISTS idx_purchase_orders_project_id ON public.purchase_orders(project_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier_id ON public.purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_po_number ON public.purchase_orders(po_number);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON public.purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_created_by ON public.purchase_orders(created_by);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_order_date ON public.purchase_orders(order_date DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_expected_delivery_date ON public.purchase_orders(expected_delivery_date);

-- 采购订单明细表索引
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_purchase_order_id ON public.purchase_order_items(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_product_id ON public.purchase_order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_sort_order ON public.purchase_order_items(purchase_order_id, sort_order);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.purchase_orders IS '采购订单表，管理向供应商的采购订单';
COMMENT ON COLUMN public.purchase_orders.po_number IS '采购订单号，格式：PO-YYYY-XXXXX';
COMMENT ON COLUMN public.purchase_orders.buyer_details IS '买方信息 (JSON格式: {name, address, city, state, postal_code, country, contact})';
COMMENT ON COLUMN public.purchase_orders.supplier_address IS '供应商地址 (JSON格式: {address, city, state, postal_code, country})';
COMMENT ON COLUMN public.purchase_orders.tax_rate IS '税率百分比，如 10 表示 10%';
COMMENT ON COLUMN public.purchase_orders.status IS '订单状态：Draft(草稿)、Sent(已发送)、Confirmed(已确认)、Processing(处理中)、Shipped(已发货)、Delivered(已交付)、Completed(已完成)、Cancelled(已取消)';

COMMENT ON TABLE public.purchase_order_items IS '采购订单明细表';
COMMENT ON COLUMN public.purchase_order_items.sort_order IS '项目排序，控制订单中的显示顺序';

-- ==================== RLS 策略 ====================

-- 启用 RLS
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;

-- 先删除可能存在的旧策略
DROP POLICY IF EXISTS "Authenticated users can view purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Authenticated users can insert purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can update their own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can delete their own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Authenticated users can view purchase order items" ON public.purchase_order_items;
DROP POLICY IF EXISTS "Authenticated users can insert purchase order items" ON public.purchase_order_items;
DROP POLICY IF EXISTS "Users can update purchase order items" ON public.purchase_order_items;
DROP POLICY IF EXISTS "Users can delete purchase order items" ON public.purchase_order_items;

-- 采购订单表 RLS 策略
-- 允许认证用户查看所有采购订单
CREATE POLICY "Authenticated users can view purchase orders" ON public.purchase_orders
    FOR SELECT 
    USING (auth.role() = 'authenticated');

-- 允许认证用户创建采购订单
CREATE POLICY "Authenticated users can insert purchase orders" ON public.purchase_orders
    FOR INSERT 
    WITH CHECK (
        auth.role() = 'authenticated' AND 
        created_by = auth.uid()
    );

-- 允许用户更新自己创建的采购订单
CREATE POLICY "Users can update their own purchase orders" ON public.purchase_orders
    FOR UPDATE 
    USING (
        auth.role() = 'authenticated' AND 
        created_by = auth.uid()
    )
    WITH CHECK (
        auth.role() = 'authenticated' AND 
        created_by = auth.uid()
    );

-- 允许用户删除自己创建的采购订单
CREATE POLICY "Users can delete their own purchase orders" ON public.purchase_orders
    FOR DELETE 
    USING (
        auth.role() = 'authenticated' AND 
        created_by = auth.uid()
    );

-- 采购订单明细表 RLS 策略
-- 允许认证用户查看采购订单明细（通过关联的采购订单）
CREATE POLICY "Authenticated users can view purchase order items" ON public.purchase_order_items
    FOR SELECT 
    USING (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE auth.role() = 'authenticated'
        )
    );

-- 允许认证用户创建采购订单明细
CREATE POLICY "Authenticated users can insert purchase order items" ON public.purchase_order_items
    FOR INSERT 
    WITH CHECK (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE created_by = auth.uid()
        )
    );

-- 允许用户更新采购订单明细（通过关联的采购订单）
CREATE POLICY "Users can update purchase order items" ON public.purchase_order_items
    FOR UPDATE 
    USING (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE created_by = auth.uid()
        )
    )
    WITH CHECK (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE created_by = auth.uid()
        )
    );

-- 允许用户删除采购订单明细（通过关联的采购订单）
CREATE POLICY "Users can delete purchase order items" ON public.purchase_order_items
    FOR DELETE 
    USING (
        auth.role() = 'authenticated' AND
        purchase_order_id IN (
            SELECT id FROM public.purchase_orders
            WHERE created_by = auth.uid()
        )
    );

