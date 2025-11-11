-- ==================== 修复 primary_contact 设计 ====================
-- 问题：primary_contact 字段存储文本，但实际应该通过 contacts 表的 is_primary 标记
-- 解决：移除 primary_contact 字段，使用 contacts 表的 is_primary BOOLEAN

-- 1. 客户表 - 移除 primary_contact 字段
ALTER TABLE public.customers DROP COLUMN IF EXISTS primary_contact;

-- 2. 供应商表 - 移除 primary_contact 字段
ALTER TABLE public.suppliers DROP COLUMN IF EXISTS primary_contact;

-- 3. 为 customer_contacts 添加唯一约束（每个客户只能有一个主要联系人）
-- 先删除旧的约束（如果存在）
ALTER TABLE public.customer_contacts 
DROP CONSTRAINT IF EXISTS customer_contacts_unique_primary;

-- 添加新的唯一约束
CREATE UNIQUE INDEX customer_contacts_unique_primary 
ON public.customer_contacts (customer_id) 
WHERE is_primary = true;

-- 4. 为 supplier_contacts 添加唯一约束（每个供应商只能有一个主要联系人）
ALTER TABLE public.supplier_contacts 
DROP CONSTRAINT IF EXISTS supplier_contacts_unique_primary;

CREATE UNIQUE INDEX supplier_contacts_unique_primary 
ON public.supplier_contacts (supplier_id) 
WHERE is_primary = true;

-- 5. 创建视图方便查询主要联系人
CREATE OR REPLACE VIEW public.customers_with_primary_contact AS
SELECT 
    c.*,
    cc.name as primary_contact_name,
    cc.email as primary_contact_email,
    cc.phone as primary_contact_phone,
    cc.mobile as primary_contact_mobile
FROM public.customers c
LEFT JOIN public.customer_contacts cc 
    ON c.id = cc.customer_id AND cc.is_primary = true;

CREATE OR REPLACE VIEW public.suppliers_with_primary_contact AS
SELECT 
    s.*,
    sc.name as primary_contact_name,
    sc.email as primary_contact_email,
    sc.phone as primary_contact_phone,
    sc.mobile as primary_contact_mobile
FROM public.suppliers s
LEFT JOIN public.supplier_contacts sc 
    ON s.id = sc.supplier_id AND sc.is_primary = true;

-- 6. 添加注释
COMMENT ON INDEX customer_contacts_unique_primary IS '确保每个客户只有一个主要联系人';
COMMENT ON INDEX supplier_contacts_unique_primary IS '确保每个供应商只有一个主要联系人';
COMMENT ON VIEW customers_with_primary_contact IS '客户视图，包含主要联系人信息';
COMMENT ON VIEW suppliers_with_primary_contact IS '供应商视图，包含主要联系人信息';

-- 7. 为视图添加 RLS 策略（继承基础表的策略）
-- 注意：视图会自动继承基础表的 RLS 策略
