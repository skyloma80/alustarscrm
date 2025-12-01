-- 为报价单添加费用明细字段
-- 支持不同贸易条款下的灵活费用项管理

-- 1. 添加费用明细字段（JSONB格式）
ALTER TABLE "public"."quotations"
ADD COLUMN IF NOT EXISTS "cost_breakdown" JSONB DEFAULT '{}';

-- 2. 添加费用明细注释
COMMENT ON COLUMN "public"."quotations"."cost_breakdown" IS '费用明细，根据Incoterm动态存储不同费用项，格式：{"product_cost": 1000, "domestic_freight": 50, "customs_clearance": 30, ...}';

-- 3. 添加Incoterm注释
COMMENT ON COLUMN "public"."quotations"."incoterm" IS '国际贸易术语（Incoterms 2020）：EXW/FOB/CFR/CIF/DDP等，决定费用项结构';

-- 4. 创建Incoterm费用项模板表（可选，用于UI预设）
CREATE TABLE IF NOT EXISTS "public"."incoterm_cost_templates" (
    "id" TEXT DEFAULT gen_random_uuid()::TEXT NOT NULL,
    "incoterm_code" TEXT NOT NULL,  -- EXW, FOB, CIF, etc.
    "cost_items" JSONB NOT NULL,    -- 费用项定义
    "display_order" INTEGER DEFAULT 0,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
    "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
    
    CONSTRAINT "incoterm_cost_templates_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "incoterm_cost_templates_code_key" UNIQUE ("incoterm_code")
);

ALTER TABLE "public"."incoterm_cost_templates" OWNER TO "postgres";

COMMENT ON TABLE "public"."incoterm_cost_templates" IS 'Incoterm费用项模板，定义不同贸易术语下的标准费用项';

-- 5. 插入标准Incoterm费用项模板
INSERT INTO "public"."incoterm_cost_templates" ("incoterm_code", "cost_items", "display_order") VALUES
-- EXW（工厂交货）- 卖方责任最小
('EXW', '{
  "items": [
    {"key": "product_cost", "label": "产品成本", "label_en": "Product Cost", "required": true, "category": "base"},
    {"key": "factory_loading", "label": "工厂装载费", "label_en": "Factory Loading", "required": false, "category": "optional"}
  ]
}', 1),

-- FOB（离岸价）- 最常用
('FOB', '{
  "items": [
    {"key": "product_cost", "label": "产品成本", "label_en": "Product Cost", "required": true, "category": "base"},
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "loading_charges", "label": "装船费", "label_en": "Loading Charges", "required": true, "category": "domestic"},
    {"key": "document_fee", "label": "文件费", "label_en": "Document Fee", "required": false, "category": "optional"}
  ]
}', 2),

-- CFR（成本加运费）
('CFR', '{
  "items": [
    {"key": "product_cost", "label": "产品成本", "label_en": "Product Cost", "required": true, "category": "base"},
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "loading_charges", "label": "装船费", "label_en": "Loading Charges", "required": true, "category": "domestic"},
    {"key": "ocean_freight", "label": "国际海运", "label_en": "Ocean Freight", "required": true, "category": "international"}
  ]
}', 3),

-- CIF（成本+保险费+运费）- 也很常用
('CIF', '{
  "items": [
    {"key": "product_cost", "label": "产品成本", "label_en": "Product Cost", "required": true, "category": "base"},
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "loading_charges", "label": "装船费", "label_en": "Loading Charges", "required": true, "category": "domestic"},
    {"key": "ocean_freight", "label": "国际海运", "label_en": "Ocean Freight", "required": true, "category": "international"},
    {"key": "insurance", "label": "保险费", "label_en": "Insurance", "required": true, "category": "international"}
  ]
}', 4),

-- CIP（运费和保险费付至）
('CIP', '{
  "items": [
    {"key": "product_cost", "label": "产品成本", "label_en": "Product Cost", "required": true, "category": "base"},
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "main_carriage", "label": "主运费", "label_en": "Main Carriage", "required": true, "category": "international"},
    {"key": "insurance", "label": "保险费", "label_en": "Insurance", "required": true, "category": "international"}
  ]
}', 5),

-- DAP（目的地交货）
('DAP', '{
  "items": [
    {"key": "product_cost", "label": "产品成本", "label_en": "Product Cost", "required": true, "category": "base"},
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "ocean_freight", "label": "国际运输", "label_en": "International Freight", "required": true, "category": "international"},
    {"key": "insurance", "label": "保险费", "label_en": "Insurance", "required": false, "category": "optional"},
    {"key": "destination_handling", "label": "目的地搬运", "label_en": "Destination Handling", "required": true, "category": "destination"}
  ]
}', 6),

-- DDP（完税后交货）- 卖方责任最大
('DDP', '{
  "items": [
    {"key": "product_cost", "label": "产品成本", "label_en": "Product Cost", "required": true, "category": "base"},
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance_export", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "ocean_freight", "label": "国际运输", "label_en": "International Freight", "required": true, "category": "international"},
    {"key": "insurance", "label": "保险费", "label_en": "Insurance", "required": true, "category": "international"},
    {"key": "import_duty", "label": "进口关税", "label_en": "Import Duty", "required": true, "category": "destination"},
    {"key": "import_vat", "label": "进口增值税", "label_en": "Import VAT", "required": true, "category": "destination"},
    {"key": "customs_clearance_import", "label": "进口清关", "label_en": "Import Customs", "required": true, "category": "destination"},
    {"key": "destination_freight", "label": "目的地运输", "label_en": "Destination Freight", "required": true, "category": "destination"}
  ]
}', 7);

-- 6. 启用RLS
ALTER TABLE "public"."incoterm_cost_templates" ENABLE ROW LEVEL SECURITY;

-- 7. 创建RLS策略（所有认证用户可读）
CREATE POLICY "Authenticated users can view incoterm templates"
ON "public"."incoterm_cost_templates"
FOR SELECT
TO authenticated
USING (true);

-- 8. 授权
GRANT SELECT ON TABLE "public"."incoterm_cost_templates" TO anon;
GRANT SELECT ON TABLE "public"."incoterm_cost_templates" TO authenticated;
GRANT ALL ON TABLE "public"."incoterm_cost_templates" TO service_role;
