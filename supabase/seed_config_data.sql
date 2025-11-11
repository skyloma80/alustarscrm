-- ==========================================
-- 配置表种子数据
-- ==========================================
-- 为外贸基础数据配置表添加初始数据
-- 执行前请确保已运行 RLS 策略脚本

-- ==================== 1. Ports（港口信息）====================
INSERT INTO public.ports (id, code, name, name_cn, country, country_cn, city, type, sort_order, description) VALUES
('port-001', 'CNSHA', 'Shanghai Port', '上海港', 'China', '中国', 'Shanghai', 'Seaport', 1, 'Major container port in China'),
('port-002', 'CNNBO', 'Ningbo Port', '宁波港', 'China', '中国', 'Ningbo', 'Seaport', 2, 'Major container port in Zhejiang'),
('port-003', 'CNSZX', 'Shenzhen Port', '深圳港', 'China', '中国', 'Shenzhen', 'Seaport', 3, 'Major container port in Guangdong'),
('port-004', 'CNGZH', 'Guangzhou Port', '广州港', 'China', '中国', 'Guangzhou', 'Seaport', 4, 'Major port in Pearl River Delta'),
('port-005', 'CNQIN', 'Qingdao Port', '青岛港', 'China', '中国', 'Qingdao', 'Seaport', 5, 'Major port in Shandong'),
('port-006', 'CNTXG', 'Tianjin Port', '天津港', 'China', '中国', 'Tianjin', 'Seaport', 6, 'Major port in Northern China'),
('port-007', 'CNXMN', 'Xiamen Port', '厦门港', 'China', '中国', 'Xiamen', 'Seaport', 7, 'Major port in Fujian'),
('port-008', 'USNYC', 'New York Port', '纽约港', 'United States', '美国', 'New York', 'Seaport', 8, 'Major US East Coast port'),
('port-009', 'USLAX', 'Los Angeles Port', '洛杉矶港', 'United States', '美国', 'Los Angeles', 'Seaport', 9, 'Major US West Coast port'),
('port-010', 'SGSIN', 'Singapore Port', '新加坡港', 'Singapore', '新加坡', 'Singapore', 'Seaport', 10, 'Major transshipment hub')
ON CONFLICT (code) DO NOTHING;

-- ==================== 2. Incoterms（贸易术语）====================
INSERT INTO public.incoterms (id, code, name, name_cn, version, sort_order, description) VALUES
('inco-001', 'EXW', 'Ex Works', '工厂交货', '2020', 1, 'Seller makes goods available at their premises'),
('inco-002', 'FCA', 'Free Carrier', '货交承运人', '2020', 2, 'Seller delivers goods to carrier nominated by buyer'),
('inco-003', 'CPT', 'Carriage Paid To', '运费付至', '2020', 3, 'Seller pays freight to destination'),
('inco-004', 'CIP', 'Carriage and Insurance Paid To', '运费保险费付至', '2020', 4, 'Seller pays freight and insurance to destination'),
('inco-005', 'DAP', 'Delivered at Place', '目的地交货', '2020', 5, 'Seller delivers when goods are placed at disposal of buyer'),
('inco-006', 'DPU', 'Delivered at Place Unloaded', '卸货地交货', '2020', 6, 'Seller delivers when goods are unloaded at destination'),
('inco-007', 'DDP', 'Delivered Duty Paid', '完税后交货', '2020', 7, 'Seller delivers goods cleared for import'),
('inco-008', 'FAS', 'Free Alongside Ship', '船边交货', '2020', 8, 'Seller delivers when goods are placed alongside vessel'),
('inco-009', 'FOB', 'Free on Board', '船上交货', '2020', 9, 'Seller delivers when goods pass ship''s rail'),
('inco-010', 'CFR', 'Cost and Freight', '成本加运费', '2020', 10, 'Seller pays freight to destination port'),
('inco-011', 'CIF', 'Cost, Insurance and Freight', '成本保险费加运费', '2020', 11, 'Seller pays freight and insurance to destination port')
ON CONFLICT (code) DO NOTHING;

-- ==================== 3. Shipping Methods（运输方式）====================
INSERT INTO public.shipping_methods (id, code, name, name_cn, type, sort_order, description) VALUES
('ship-001', 'SEA', 'Sea Freight', '海运', 'Ocean', 1, 'Transportation by sea vessel'),
('ship-002', 'AIR', 'Air Freight', '空运', 'Air', 2, 'Transportation by aircraft'),
('ship-003', 'RAIL', 'Rail Freight', '铁路运输', 'Rail', 3, 'Transportation by railway'),
('ship-004', 'TRUCK', 'Truck Freight', '公路运输', 'Road', 4, 'Transportation by truck'),
('ship-005', 'EXPRESS', 'Express Delivery', '快递', 'Express', 5, 'Fast courier service'),
('ship-006', 'FCL', 'Full Container Load', '整柜', 'Ocean', 6, 'Full container shipment'),
('ship-007', 'LCL', 'Less than Container Load', '拼柜', 'Ocean', 7, 'Consolidated container shipment'),
('ship-008', 'MULTIMODAL', 'Multimodal Transport', '多式联运', 'Combined', 8, 'Combined transportation methods')
ON CONFLICT (code) DO NOTHING;

-- ==================== 4. Payment Terms（付款条件）====================
INSERT INTO public.payment_terms (id, code, name, name_cn, type, days, sort_order, description) VALUES
('pay-001', 'TT', 'Telegraphic Transfer', '电汇', 'Wire Transfer', 0, 1, 'Bank wire transfer'),
('pay-002', 'LC', 'Letter of Credit', '信用证', 'L/C', 0, 2, 'Documentary credit'),
('pay-003', 'DP', 'Documents against Payment', '付款交单', 'D/P', 0, 3, 'Payment against documents'),
('pay-004', 'DA', 'Documents against Acceptance', '承兑交单', 'D/A', 30, 4, 'Acceptance against documents'),
('pay-005', 'OA', 'Open Account', '赊账', 'Credit', 30, 5, 'Payment after delivery'),
('pay-006', 'CAD', 'Cash Against Documents', '凭单付现', 'Cash', 0, 6, 'Cash payment on documents'),
('pay-007', 'COD', 'Cash on Delivery', '货到付款', 'Cash', 0, 7, 'Payment on delivery'),
('pay-008', 'NET30', 'Net 30 Days', '30天账期', 'Credit', 30, 8, 'Payment due in 30 days'),
('pay-009', 'NET60', 'Net 60 Days', '60天账期', 'Credit', 60, 9, 'Payment due in 60 days'),
('pay-010', 'NET90', 'Net 90 Days', '90天账期', 'Credit', 90, 10, 'Payment due in 90 days')
ON CONFLICT (code) DO NOTHING;

-- ==================== 5. Packing Types（包装类型）====================
INSERT INTO public.packing_types (id, code, name, name_cn, sort_order, description) VALUES
('pack-001', 'CARTON', 'Carton Box', '纸箱', 1, 'Standard cardboard carton'),
('pack-002', 'PALLET', 'Pallet', '托盘', 2, 'Wooden or plastic pallet'),
('pack-003', 'CRATE', 'Wooden Crate', '木箱', 3, 'Heavy duty wooden crate'),
('pack-004', 'BAG', 'Bag', '袋装', 4, 'Plastic or woven bag'),
('pack-005', 'DRUM', 'Drum', '桶装', 5, 'Metal or plastic drum'),
('pack-006', 'BUNDLE', 'Bundle', '捆装', 6, 'Bundled packaging'),
('pack-007', 'BULK', 'Bulk', '散装', 7, 'Loose bulk packaging'),
('pack-008', 'SHRINK', 'Shrink Wrap', '收缩膜', 8, 'Shrink wrapped packaging')
ON CONFLICT (code) DO NOTHING;

-- ==================== 6. Container Types（集装箱类型）====================
INSERT INTO public.container_types (id, code, name, name_cn, size, capacity, sort_order, description) VALUES
('cont-001', '20GP', '20ft General Purpose', '20英尺普通柜', '20ft', '33 CBM', 1, 'Standard 20 foot container'),
('cont-002', '40GP', '40ft General Purpose', '40英尺普通柜', '40ft', '67 CBM', 2, 'Standard 40 foot container'),
('cont-003', '40HC', '40ft High Cube', '40英尺高柜', '40ft', '76 CBM', 3, 'High cube 40 foot container'),
('cont-004', '45HC', '45ft High Cube', '45英尺高柜', '45ft', '86 CBM', 4, 'High cube 45 foot container'),
('cont-005', '20RF', '20ft Reefer', '20英尺冷藏柜', '20ft', '28 CBM', 5, 'Refrigerated 20 foot container'),
('cont-006', '40RF', '40ft Reefer', '40英尺冷藏柜', '40ft', '58 CBM', 6, 'Refrigerated 40 foot container'),
('cont-007', '20OT', '20ft Open Top', '20英尺开顶柜', '20ft', '33 CBM', 7, 'Open top 20 foot container'),
('cont-008', '40OT', '40ft Open Top', '40英尺开顶柜', '40ft', '67 CBM', 8, 'Open top 40 foot container')
ON CONFLICT (code) DO NOTHING;

-- ==================== 7. Certifications（认证证书）====================
INSERT INTO public.certifications (id, code, name, name_cn, issuer, sort_order, description) VALUES
('cert-001', 'CE', 'CE Marking', 'CE认证', 'EU', 1, 'European Conformity certification'),
('cert-002', 'ISO9001', 'ISO 9001', 'ISO9001质量管理', 'ISO', 2, 'Quality management system'),
('cert-003', 'ISO14001', 'ISO 14001', 'ISO14001环境管理', 'ISO', 3, 'Environmental management system'),
('cert-004', 'FDA', 'FDA Approval', 'FDA认证', 'US FDA', 4, 'US Food and Drug Administration approval'),
('cert-005', 'RoHS', 'RoHS Compliance', 'RoHS认证', 'EU', 5, 'Restriction of Hazardous Substances'),
('cert-006', 'FCC', 'FCC Certification', 'FCC认证', 'US FCC', 6, 'Federal Communications Commission'),
('cert-007', 'UL', 'UL Certification', 'UL认证', 'UL', 7, 'Underwriters Laboratories certification'),
('cert-008', 'CCC', 'China Compulsory Certificate', '3C认证', 'China', 8, 'China Compulsory Certification'),
('cert-009', 'GS', 'GS Mark', 'GS认证', 'Germany', 9, 'Geprüfte Sicherheit (Tested Safety)'),
('cert-010', 'REACH', 'REACH Compliance', 'REACH认证', 'EU', 10, 'Registration, Evaluation, Authorization of Chemicals')
ON CONFLICT (code) DO NOTHING;

-- ==================== 8. Trade Types（贸易类型）====================
INSERT INTO public.trade_types (id, code, name, name_cn, sort_order, description) VALUES
('trade-001', 'GENERAL', 'General Trade', '一般贸易', 1, 'Standard import/export trade'),
('trade-002', 'PROCESSING', 'Processing Trade', '来料加工', 2, 'Processing with supplied materials'),
('trade-003', 'ASSEMBLY', 'Processing with Assembly', '来件装配', 3, 'Assembly with supplied parts'),
('trade-004', 'COMPENSATION', 'Compensation Trade', '补偿贸易', 4, 'Compensation trade'),
('trade-005', 'CONSIGNMENT', 'Consignment Trade', '寄售贸易', 5, 'Consignment sales'),
('trade-006', 'BARTER', 'Barter Trade', '易货贸易', 6, 'Barter exchange'),
('trade-007', 'BORDER', 'Border Trade', '边境贸易', 7, 'Cross-border trade'),
('trade-008', 'ENTREPOT', 'Entrepot Trade', '转口贸易', 8, 'Re-export trade')
ON CONFLICT (code) DO NOTHING;

-- ==================== 9. Units of Measurement（计量单位）====================
INSERT INTO public.units_of_measurement (id, code, name, name_cn, type, sort_order, description) VALUES
('unit-001', 'PCS', 'Pieces', '件', 'Quantity', 1, 'Individual pieces'),
('unit-002', 'SET', 'Sets', '套', 'Quantity', 2, 'Complete sets'),
('unit-003', 'CTN', 'Cartons', '箱', 'Quantity', 3, 'Carton boxes'),
('unit-004', 'KG', 'Kilograms', '千克', 'Weight', 4, 'Weight in kilograms'),
('unit-005', 'LB', 'Pounds', '磅', 'Weight', 5, 'Weight in pounds'),
('unit-006', 'TON', 'Metric Tons', '吨', 'Weight', 6, 'Weight in metric tons'),
('unit-007', 'M', 'Meters', '米', 'Length', 7, 'Length in meters'),
('unit-008', 'FT', 'Feet', '英尺', 'Length', 8, 'Length in feet'),
('unit-009', 'CBM', 'Cubic Meters', '立方米', 'Volume', 9, 'Volume in cubic meters'),
('unit-010', 'CFT', 'Cubic Feet', '立方英尺', 'Volume', 10, 'Volume in cubic feet'),
('unit-011', 'L', 'Liters', '升', 'Volume', 11, 'Volume in liters'),
('unit-012', 'GAL', 'Gallons', '加仑', 'Volume', 12, 'Volume in gallons')
ON CONFLICT (code) DO NOTHING;

-- ==================== 10. Insurance Types（保险类型）====================
INSERT INTO public.insurance_types (id, code, name, name_cn, coverage, sort_order, description) VALUES
('ins-001', 'ALL_RISKS', 'All Risks', '一切险', 'Comprehensive', 1, 'Comprehensive coverage for all risks'),
('ins-002', 'WPA', 'With Particular Average', '水渍险', 'Partial Loss', 2, 'Coverage for partial loss'),
('ins-003', 'FPA', 'Free from Particular Average', '平安险', 'Total Loss', 3, 'Coverage for total loss only'),
('ins-004', 'TPND', 'Theft, Pilferage and Non-delivery', '偷窃提货不着险', 'Theft', 4, 'Coverage for theft and non-delivery'),
('ins-005', 'RAIN', 'Rain and Fresh Water Damage', '淡水雨淋险', 'Water Damage', 5, 'Coverage for rain and water damage'),
('ins-006', 'BREAKAGE', 'Breakage', '破碎险', 'Breakage', 6, 'Coverage for breakage'),
('ins-007', 'LEAKAGE', 'Leakage', '渗漏险', 'Leakage', 7, 'Coverage for leakage'),
('ins-008', 'WAR', 'War Risk', '战争险', 'War', 8, 'Coverage for war risks'),
('ins-009', 'STRIKE', 'Strike Risk', '罢工险', 'Strike', 9, 'Coverage for strike risks')
ON CONFLICT (code) DO NOTHING;

-- ==================== 11. Shipping Lines（船公司/承运人）====================
INSERT INTO public.shipping_lines (id, code, name, name_cn, type, website, sort_order, description) VALUES
('line-001', 'MAERSK', 'Maersk Line', '马士基航运', 'Ocean', 'www.maersk.com', 1, 'World largest container shipping company'),
('line-002', 'MSC', 'Mediterranean Shipping Company', '地中海航运', 'Ocean', 'www.msc.com', 2, 'Second largest container shipping company'),
('line-003', 'CMA', 'CMA CGM', '达飞海运', 'Ocean', 'www.cma-cgm.com', 3, 'French container shipping company'),
('line-004', 'COSCO', 'COSCO Shipping', '中远海运', 'Ocean', 'www.cosco-shipping.com', 4, 'Chinese state-owned shipping company'),
('line-005', 'HAPAG', 'Hapag-Lloyd', '赫伯罗特', 'Ocean', 'www.hapag-lloyd.com', 5, 'German container shipping company'),
('line-006', 'ONE', 'Ocean Network Express', 'ONE海运', 'Ocean', 'www.one-line.com', 6, 'Japanese container shipping company'),
('line-007', 'EVERGREEN', 'Evergreen Marine', '长荣海运', 'Ocean', 'www.evergreen-marine.com', 7, 'Taiwanese container shipping company'),
('line-008', 'YANGMING', 'Yang Ming Marine', '阳明海运', 'Ocean', 'www.yangming.com', 8, 'Taiwanese container shipping company'),
('line-009', 'DHL', 'DHL Express', 'DHL快递', 'Express', 'www.dhl.com', 9, 'International express delivery'),
('line-010', 'FEDEX', 'FedEx', '联邦快递', 'Express', 'www.fedex.com', 10, 'American express delivery'),
('line-011', 'UPS', 'United Parcel Service', 'UPS快递', 'Express', 'www.ups.com', 11, 'American package delivery'),
('line-012', 'TNT', 'TNT Express', 'TNT快递', 'Express', 'www.tnt.com', 12, 'International express delivery')
ON CONFLICT (code) DO NOTHING;

-- ==================== 12. Customs Documents（报关文件）====================
INSERT INTO public.customs_documents (id, code, name, name_cn, required, sort_order, description) VALUES
('doc-001', 'INVOICE', 'Commercial Invoice', '商业发票', true, 1, 'Invoice for customs clearance'),
('doc-002', 'PACKING', 'Packing List', '装箱单', true, 2, 'Detailed packing information'),
('doc-003', 'BL', 'Bill of Lading', '提单', true, 3, 'Transport document'),
('doc-004', 'CO', 'Certificate of Origin', '原产地证', false, 4, 'Certificate proving origin of goods'),
('doc-005', 'CI', 'Certificate of Insurance', '保险单', false, 5, 'Insurance certificate'),
('doc-006', 'QC', 'Quality Certificate', '质量证书', false, 6, 'Product quality certificate'),
('doc-007', 'FUMIGATION', 'Fumigation Certificate', '熏蒸证书', false, 7, 'Fumigation treatment certificate'),
('doc-008', 'HEALTH', 'Health Certificate', '卫生证书', false, 8, 'Health and sanitary certificate'),
('doc-009', 'INSPECTION', 'Inspection Certificate', '检验证书', false, 9, 'Goods inspection certificate'),
('doc-010', 'LICENSE', 'Import/Export License', '进出口许可证', false, 10, 'Import or export license'),
('doc-011', 'CUSTOMS', 'Customs Declaration', '报关单', true, 11, 'Customs declaration form'),
('doc-012', 'BENEFICIARY', 'Beneficiary Certificate', '受益人证明', false, 12, 'Beneficiary certification')
ON CONFLICT (code) DO NOTHING;

-- 完成提示
DO $$
BEGIN
    RAISE NOTICE '✅ 配置表种子数据插入完成！';
    RAISE NOTICE '📊 已插入数据：';
    RAISE NOTICE '  - Ports: 10 条';
    RAISE NOTICE '  - Incoterms: 11 条';
    RAISE NOTICE '  - Shipping Methods: 8 条';
    RAISE NOTICE '  - Payment Terms: 10 条';
    RAISE NOTICE '  - Packing Types: 8 条';
    RAISE NOTICE '  - Container Types: 8 条';
    RAISE NOTICE '  - Certifications: 10 条';
    RAISE NOTICE '  - Trade Types: 8 条';
    RAISE NOTICE '  - Units of Measurement: 12 条';
    RAISE NOTICE '  - Insurance Types: 9 条';
    RAISE NOTICE '  - Shipping Lines: 12 条';
    RAISE NOTICE '  - Customs Documents: 12 条';
END $$;
