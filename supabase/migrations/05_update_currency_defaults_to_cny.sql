-- 统一将核心表的货币字段默认值从 USD 改为 CNY
-- 符合中国外贸企业的实际业务需求

-- 只修改确定存在的核心表

-- 1. products 表 - 产品价格货币（如果存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_schema = 'public' 
               AND table_name = 'products' 
               AND column_name = 'currency') THEN
        ALTER TABLE "public"."products" ALTER COLUMN "currency" SET DEFAULT 'CNY';
    END IF;
END $$;

-- 2. projects 表 - 项目预估货币（如果存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_schema = 'public' 
               AND table_name = 'projects' 
               AND column_name = 'currency') THEN
        ALTER TABLE "public"."projects" ALTER COLUMN "currency" SET DEFAULT 'CNY';
    END IF;
END $$;

-- 3. quotations 表 - 报价单货币（如果存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_schema = 'public' 
               AND table_name = 'quotations' 
               AND column_name = 'currency') THEN
        ALTER TABLE "public"."quotations" ALTER COLUMN "currency" SET DEFAULT 'CNY';
    END IF;
END $$;

-- 4. rfqs 表 - RFQ 货币（如果存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_schema = 'public' 
               AND table_name = 'rfqs' 
               AND column_name = 'currency') THEN
        ALTER TABLE "public"."rfqs" ALTER COLUMN "currency" SET DEFAULT 'CNY';
    END IF;
END $$;

-- 5. rfq_items 表 - RFQ 产品明细货币（如果存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_schema = 'public' 
               AND table_name = 'rfq_items' 
               AND column_name = 'currency') THEN
        ALTER TABLE "public"."rfq_items" ALTER COLUMN "currency" SET DEFAULT 'CNY';
    END IF;
END $$;

-- 6. rfq_quotations 表 - RFQ 供应商报价货币（如果存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_schema = 'public' 
               AND table_name = 'rfq_quotations' 
               AND column_name = 'currency') THEN
        ALTER TABLE "public"."rfq_quotations" ALTER COLUMN "currency" SET DEFAULT 'CNY';
    END IF;
END $$;

-- 7. customers 表 - 客户默认货币（如果存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_schema = 'public' 
               AND table_name = 'customers' 
               AND column_name = 'currency') THEN
        ALTER TABLE "public"."customers" ALTER COLUMN "currency" SET DEFAULT 'CNY';
    END IF;
END $$;

-- 8. orders 表 - 销售订单货币（如果存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_schema = 'public' 
               AND table_name = 'orders' 
               AND column_name = 'currency') THEN
        ALTER TABLE "public"."orders" ALTER COLUMN "currency" SET DEFAULT 'CNY';
    END IF;
END $$;
