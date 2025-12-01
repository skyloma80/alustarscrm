-- 从Incoterm费用模板中移除产品成本项
-- 产品成本应该在产品明细表格中管理，不应该在Incoterm费用中重复录入

-- EXW - 移除product_cost，只保留可选的工厂装载费
UPDATE "public"."incoterm_cost_templates"
SET cost_items = '{
  "items": [
    {"key": "factory_loading", "label": "工厂装载费", "label_en": "Factory Loading", "required": false, "category": "optional"}
  ]
}'
WHERE incoterm_code = 'EXW';

-- FOB - 移除product_cost
UPDATE "public"."incoterm_cost_templates"
SET cost_items = '{
  "items": [
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "loading_charges", "label": "装船费", "label_en": "Loading Charges", "required": true, "category": "domestic"},
    {"key": "document_fee", "label": "文件费", "label_en": "Document Fee", "required": false, "category": "optional"}
  ]
}'
WHERE incoterm_code = 'FOB';

-- CFR - 移除product_cost
UPDATE "public"."incoterm_cost_templates"
SET cost_items = '{
  "items": [
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "loading_charges", "label": "装船费", "label_en": "Loading Charges", "required": true, "category": "domestic"},
    {"key": "ocean_freight", "label": "国际海运", "label_en": "Ocean Freight", "required": true, "category": "international"}
  ]
}'
WHERE incoterm_code = 'CFR';

-- CIF - 移除product_cost
UPDATE "public"."incoterm_cost_templates"
SET cost_items = '{
  "items": [
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "loading_charges", "label": "装船费", "label_en": "Loading Charges", "required": true, "category": "domestic"},
    {"key": "ocean_freight", "label": "国际海运", "label_en": "Ocean Freight", "required": true, "category": "international"},
    {"key": "insurance", "label": "保险费", "label_en": "Insurance", "required": true, "category": "international"}
  ]
}'
WHERE incoterm_code = 'CIF';

-- CIP - 移除product_cost
UPDATE "public"."incoterm_cost_templates"
SET cost_items = '{
  "items": [
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "main_carriage", "label": "主运费", "label_en": "Main Carriage", "required": true, "category": "international"},
    {"key": "insurance", "label": "保险费", "label_en": "Insurance", "required": true, "category": "international"}
  ]
}'
WHERE incoterm_code = 'CIP';

-- DAP - 移除product_cost
UPDATE "public"."incoterm_cost_templates"
SET cost_items = '{
  "items": [
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "ocean_freight", "label": "国际运输", "label_en": "International Freight", "required": true, "category": "international"},
    {"key": "insurance", "label": "保险费", "label_en": "Insurance", "required": false, "category": "optional"},
    {"key": "destination_handling", "label": "目的地搬运", "label_en": "Destination Handling", "required": true, "category": "destination"}
  ]
}'
WHERE incoterm_code = 'DAP';

-- DDP - 移除product_cost
UPDATE "public"."incoterm_cost_templates"
SET cost_items = '{
  "items": [
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true, "category": "domestic"},
    {"key": "customs_clearance_export", "label": "出口报关", "label_en": "Export Customs", "required": true, "category": "domestic"},
    {"key": "ocean_freight", "label": "国际运输", "label_en": "International Freight", "required": true, "category": "international"},
    {"key": "insurance", "label": "保险费", "label_en": "Insurance", "required": true, "category": "international"},
    {"key": "import_duty", "label": "进口关税", "label_en": "Import Duty", "required": true, "category": "destination"},
    {"key": "import_vat", "label": "进口增值税", "label_en": "Import VAT", "required": true, "category": "destination"},
    {"key": "customs_clearance_import", "label": "进口清关", "label_en": "Import Customs", "required": true, "category": "destination"},
    {"key": "destination_freight", "label": "目的地运输", "label_en": "Destination Freight", "required": true, "category": "destination"}
  ]
}'
WHERE incoterm_code = 'DDP';

-- 添加说明注释
COMMENT ON TABLE "public"."incoterm_cost_templates" IS 'Incoterm费用项模板 - 仅包含物流和贸易相关费用，产品成本在产品明细中管理';
