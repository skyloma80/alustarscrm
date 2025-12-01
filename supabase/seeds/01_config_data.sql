-- AluStartsCRM 配置数据种子文件
-- 完整版：包含外贸业务中常用的配置数据

-- ==================== 港口数据 ====================
INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, is_active, sort_order) VALUES
-- 中国主要港口
('CNSHA', 'Shanghai', '上海', 'China', '中国', 'Shanghai', 'Seaport', true, 1),
('CNSZX', 'Shenzhen', '深圳', 'China', '中国', 'Shenzhen', 'Seaport', true, 2),
('CNNGB', 'Ningbo', '宁波', 'China', '中国', 'Ningbo', 'Seaport', true, 3),
('CNQIN', 'Qingdao', '青岛', 'China', '中国', 'Qingdao', 'Seaport', true, 4),
('CNTXG', 'Tianjin Xingang', '天津新港', 'China', '中国', 'Tianjin', 'Seaport', true, 5),
('CNXMN', 'Xiamen', '厦门', 'China', '中国', 'Xiamen', 'Seaport', true, 6),
('CNGGZ', 'Guangzhou', '广州', 'China', '中国', 'Guangzhou', 'Seaport', true, 7),

-- 美国主要港口
('USLAX', 'Los Angeles', '洛杉矶', 'United States', '美国', 'Los Angeles', 'Seaport', true, 11),
('USLGB', 'Long Beach', '长滩', 'United States', '美国', 'Long Beach', 'Seaport', true, 12),
('USNYC', 'New York', '纽约', 'United States', '美国', 'New York', 'Seaport', true, 13),
('USSEA', 'Seattle', '西雅图', 'United States', '美国', 'Seattle', 'Seaport', true, 14),
('USOAK', 'Oakland', '奥克兰', 'United States', '美国', 'Oakland', 'Seaport', true, 15),

-- 欧洲主要港口
('DEHAM', 'Hamburg', '汉堡', 'Germany', '德国', 'Hamburg', 'Seaport', true, 21),
('NLRTM', 'Rotterdam', '鹿特丹', 'Netherlands', '荷兰', 'Rotterdam', 'Seaport', true, 22),
('BEANR', 'Antwerp', '安特卫普', 'Belgium', '比利时', 'Antwerp', 'Seaport', true, 23),
('GBFXT', 'Felixstowe', '费利克斯托', 'United Kingdom', '英国', 'Felixstowe', 'Seaport', true, 24),

-- 其他重要港口
('SGSIN', 'Singapore', '新加坡', 'Singapore', '新加坡', 'Singapore', 'Seaport', true, 31),
('JPTYO', 'Tokyo', '东京', 'Japan', '日本', 'Tokyo', 'Seaport', true, 32),
('HKHKG', 'Hong Kong', '香港', 'Hong Kong', '香港', 'Hong Kong', 'Seaport', true, 33),
('KRPUS', 'Pusan', '釜山', 'South Korea', '韩国', 'Pusan', 'Seaport', true, 34)
ON CONFLICT (code) DO NOTHING;

-- ==================== 贸易术语数据 ====================
INSERT INTO public.incoterms (code, name, name_cn, version, is_active, sort_order) VALUES
-- 常用贸易术语
('EXW', 'Ex Works', '工厂交货', '2020', true, 1),
('FCA', 'Free Carrier', '货交承运人', '2020', true, 2),
('CPT', 'Carriage Paid To', '运费付至', '2020', true, 3),
('CIP', 'Carriage and Insurance Paid to', '运费保险费付至', '2020', true, 4),
('DAT', 'Delivered At Terminal', '终点站交货', '2020', true, 5),
('DAP', 'Delivered At Place', '目的地交货', '2020', true, 6),
('DDP', 'Delivered Duty Paid', '完税后交货', '2020', true, 7),
('FAS', 'Free Alongside Ship', '船边交货', '2020', true, 8),
('FOB', 'Free On Board', '船上交货', '2020', true, 9),
('CFR', 'Cost and Freight', '成本加运费', '2020', true, 10),
('CIF', 'Cost, Insurance and Freight', '成本保险费加运费', '2020', true, 11)
ON CONFLICT (code) DO NOTHING;

-- ==================== 运输方式数据 ====================
INSERT INTO public.shipping_methods (code, name, name_cn, type, is_active, sort_order) VALUES
-- 海运
('SEA_FCL', 'Sea Freight - FCL', '海运整箱', 'sea', true, 1),
('SEA_LCL', 'Sea Freight - LCL', '海运拼箱', 'sea', true, 2),
('SEA_BULK', 'Sea Freight - Bulk', '海运散货', 'sea', true, 3),

-- 空运
('AIR_EXPRESS', 'Air Express', '航空快递', 'air', true, 11),
('AIR_CARGO', 'Air Cargo', '航空货运', 'air', true, 12),

-- 陆运
('TRUCK', 'Truck Transport', '卡车运输', 'land', true, 21),
('RAIL', 'Railway Transport', '铁路运输', 'land', true, 22),

-- 快递
('DHL', 'DHL Express', 'DHL快递', 'courier', true, 31),
('FEDEX', 'FedEx Express', 'FedEx快递', 'courier', true, 32),
('UPS', 'UPS Express', 'UPS快递', 'courier', true, 33),
('TNT', 'TNT Express', 'TNT快递', 'courier', true, 34)
ON CONFLICT (code) DO NOTHING;

-- ==================== 付款条款数据 ====================
INSERT INTO public.payment_terms (code, name, name_cn, type, days, is_active, sort_order) VALUES
-- 电汇类
('T/T_ADVANCE', 'T/T in Advance', '电汇预付', 'prepaid', 0, true, 1),
('T/T_SIGHT', 'T/T at Sight', '电汇即期', 'cash', 0, true, 2),
('T/T_15', 'T/T 15 days', '电汇15天', 'credit', 15, true, 3),
('T/T_30', 'T/T 30 days', '电汇30天', 'credit', 30, true, 4),
('T/T_60', 'T/T 60 days', '电汇60天', 'credit', 60, true, 5),
('T/T_90', 'T/T 90 days', '电汇90天', 'credit', 90, true, 6),

-- 信用证类
('L/C_SIGHT', 'L/C at Sight', '即期信用证', 'lc', 0, true, 11),
('L/C_30', 'L/C 30 days', '远期信用证30天', 'lc', 30, true, 12),
('L/C_60', 'L/C 60 days', '远期信用证60天', 'lc', 60, true, 13),
('L/C_90', 'L/C 90 days', '远期信用证90天', 'lc', 90, true, 14),

-- 托收类
('D/P_SIGHT', 'D/P at Sight', '即期付款交单', 'collection', 0, true, 21),
('D/A_30', 'D/A 30 days', '承兑交单30天', 'collection', 30, true, 22),
('D/A_60', 'D/A 60 days', '承兑交单60天', 'collection', 60, true, 23),

-- 其他
('O/A_30', 'Open Account 30 days', '赊账30天', 'oa', 30, true, 31),
('COD', 'Cash on Delivery', '货到付款', 'cash', 0, true, 32),
('CASH', 'Cash Payment', '现金付款', 'cash', 0, true, 33)
ON CONFLICT (code) DO NOTHING;

-- ==================== 包装类型数据 ====================
INSERT INTO public.packing_types (code, name, name_cn, is_active, sort_order) VALUES
('CARTON', 'Carton Box', '纸箱', true, 1),
('PALLET', 'Wooden Pallet', '木托盘', true, 2),
('CASE', 'Wooden Case', '木箱', true, 3),
('CRATE', 'Wooden Crate', '木条箱', true, 4),
('BAG', 'Woven Bag', '编织袋', true, 5),
('DRUM', 'Steel Drum', '铁桶', true, 6),
('BARREL', 'Plastic Barrel', '塑料桶', true, 7),
('BUNDLE', 'Bundle', '捆装', true, 8),
('ROLL', 'Roll Packing', '卷装', true, 9),
('BULK', 'Bulk Cargo', '散装', true, 10)
ON CONFLICT (code) DO NOTHING;

-- ==================== 集装箱类型数据 ====================
INSERT INTO public.container_types (code, name, name_cn, size, capacity, is_active, sort_order) VALUES
('20GP', '20ft General Purpose', '20英尺普通柜', '20ft', '28 CBM', true, 1),
('40GP', '40ft General Purpose', '40英尺普通柜', '40ft', '58 CBM', true, 2),
('40HQ', '40ft High Cube', '40英尺高柜', '40ft', '68 CBM', true, 3),
('45HQ', '45ft High Cube', '45英尺高柜', '45ft', '76 CBM', true, 4),
('20RF', '20ft Reefer', '20英尺冷藏柜', '20ft', '26 CBM', true, 5),
('40RF', '40ft Reefer', '40英尺冷藏柜', '40ft', '56 CBM', true, 6),
('20OT', '20ft Open Top', '20英尺开顶柜', '20ft', '28 CBM', true, 7),
('40OT', '40ft Open Top', '40英尺开顶柜', '40ft', '58 CBM', true, 8),
('20FR', '20ft Flat Rack', '20英尺框架柜', '20ft', 'N/A', true, 9),
('40FR', '40ft Flat Rack', '40英尺框架柜', '40ft', 'N/A', true, 10)
ON CONFLICT (code) DO NOTHING;

-- ==================== 计量单位数据 ====================
INSERT INTO public.units_of_measurement (code, name, name_cn, type, is_active, sort_order) VALUES
-- 数量单位
('PCS', 'Pieces', '件', 'quantity', true, 1),
('SET', 'Sets', '套', 'quantity', true, 2),
('PAIR', 'Pairs', '对', 'quantity', true, 3),
('DOZ', 'Dozen', '打', 'quantity', true, 4),
('CTN', 'Cartons', '箱', 'quantity', true, 5),
('PKG', 'Packages', '包', 'quantity', true, 6),

-- 重量单位
('KG', 'Kilograms', '千克', 'weight', true, 11),
('G', 'Grams', '克', 'weight', true, 12),
('MT', 'Metric Tons', '公吨', 'weight', true, 13),
('LB', 'Pounds', '磅', 'weight', true, 14),

-- 长度单位
('M', 'Meters', '米', 'length', true, 21),
('CM', 'Centimeters', '厘米', 'length', true, 22),
('MM', 'Millimeters', '毫米', 'length', true, 23),
('FT', 'Feet', '英尺', 'length', true, 24),
('IN', 'Inches', '英寸', 'length', true, 25),

-- 面积单位
('SQM', 'Square Meters', '平方米', 'area', true, 31),
('SQFT', 'Square Feet', '平方英尺', 'area', true, 32),

-- 体积单位
('CBM', 'Cubic Meters', '立方米', 'volume', true, 41),
('L', 'Liters', '升', 'volume', true, 42),
('CUFT', 'Cubic Feet', '立方英尺', 'volume', true, 43)
ON CONFLICT (code) DO NOTHING;

-- ==================== 证书认证数据 ====================
INSERT INTO public.certifications (code, name, name_cn, issuer, is_active, sort_order) VALUES
-- 质量管理体系
('ISO9001', 'ISO 9001:2015', 'ISO 9001:2015 质量管理体系', 'ISO', true, 1),
('ISO14001', 'ISO 14001', 'ISO 14001 环境管理体系', 'ISO', true, 2),
('ISO45001', 'ISO 45001', 'ISO 45001 职业健康安全管理体系', 'ISO', true, 3),

-- 欧盟认证
('CE', 'CE Marking', 'CE标识', '欧盟', true, 11),
('RoHS', 'RoHS Directive', 'RoHS指令', '欧盟', true, 12),
('REACH', 'REACH Regulation', 'REACH法规', '欧盟', true, 13),

-- 美国认证
('FCC', 'FCC Certification', 'FCC认证', 'FCC', true, 21),
('UL', 'UL Certification', 'UL认证', 'UL', true, 22),
('FDA', 'FDA Approval', 'FDA批准', 'FDA', true, 23),

-- 中国认证
('CCC', '3C Certification', '3C强制认证', '中国', true, 31),
('SRRC', 'SRRC Certification', 'SRRC型号核准', '中国', true, 32),

-- 行业认证
('GMP', 'Good Manufacturing Practice', '良好生产规范', 'Various', true, 41),
('HACCP', 'Hazard Analysis Critical Control Points', 'HACCP食品安全管理体系', 'Various', true, 42),
('FSC', 'Forest Stewardship Council', 'FSC森林管理委员会认证', 'FSC', true, 43)
ON CONFLICT (code) DO NOTHING;

-- ==================== 贸易类型数据 ====================
INSERT INTO public.trade_types (code, name, name_cn, is_active, sort_order) VALUES
('EXPORT', 'Export Trade', '出口贸易', true, 1),
('IMPORT', 'Import Trade', '进口贸易', true, 2),
('TRANSIT', 'Transit Trade', '转口贸易', true, 3),
('RE_EXPORT', 'Re-export Trade', '转口贸易', true, 4),
('ENTREPOT', 'Entrepot Trade', '中转贸易', true, 5),
('PROCESSING', 'Processing Trade', '加工贸易', true, 6),
('COMPENSATION', 'Compensation Trade', '补偿贸易', true, 7),
('BARTER', 'Barter Trade', '易货贸易', true, 8)
ON CONFLICT (code) DO NOTHING;

-- ==================== 保险类型数据 ====================
INSERT INTO public.insurance_types (code, name, name_cn, coverage, is_active, sort_order) VALUES
-- 基本险
('FPA', 'Free from Particular Average', '平安险', '基本险种，承保全损和共同海损', true, 1),
('WPA', 'With Particular Average', '水渍险', '承保单独海损、全损和共同海损', true, 2),
('ALL_RISKS', 'All Risks', '一切险', '最全面的保险，承保所有外来风险', true, 3),

-- 附加险
('TPND', 'Theft, Pilferage and Non-delivery', '盗窃提货不着险', '承保盗窃、偿失和交货不着风险', true, 11),
('RAIN', 'Rain and Fresh Water Damage', '淡水雨淋险', '承保淡水、雨水造成的损失', true, 12),
('HOOK', 'Hook Damage', '钩损险', '承保钩子、吸盘等装卸工具损坏', true, 13),
('BREAKAGE', 'Breakage', '破碎险', '承保易碎物品的破碎风险', true, 14),
('CONTAMINATION', 'Contamination', '污染险', '承保因污染造成的损失', true, 15),
('LEAKAGE', 'Leakage', '渗漏险', '承保液体类货物的渗漏风险', true, 16),

-- 特殊险种
('STRIKE', 'Strike Risk', '罢工险', '承保罢工、骚乱造成的损失', true, 21),
('WAR', 'War Risk', '战争险', '承保战争、类似战争行为造成的损失', true, 22),
('MLWS', 'Malicious Damage & Shortage', '恶意损害短量险', '承保恶意损害和短量风险', true, 23)
ON CONFLICT (code) DO NOTHING;

-- ==================== 承运人数据 ====================
INSERT INTO public.shipping_lines (code, name, name_cn, type, is_active, sort_order) VALUES
-- 主要船公司
('COSCO', 'COSCO Shipping', '中远海运', 'shipping_line', true, 1),
('MSC', 'Mediterranean Shipping Company', '地中海航运', 'shipping_line', true, 2),
('MAERSK', 'Maersk Line', '马士基航运', 'shipping_line', true, 3),
('CMA', 'CMA CGM', '达飞轮船', 'shipping_line', true, 4),
('EVERGREEN', 'Evergreen Line', '长荣海运', 'shipping_line', true, 5),
('HAPAG', 'Hapag-Lloyd', '赫伯罗德', 'shipping_line', true, 6),
('ONE', 'Ocean Network Express', 'ONE海洋网联快递', 'shipping_line', true, 7),
('HMM', 'HMM (Hyundai Merchant Marine)', '韩进海运', 'shipping_line', true, 8),
('YANG_MING', 'Yang Ming Line', '阳明海运', 'shipping_line', true, 9),
('PIL', 'Pacific International Lines', '太平洋国际航运', 'shipping_line', true, 10),

-- 航空公司
('AIR_CHINA', 'Air China Cargo', '中国国际航空货运', 'airline', true, 21),
('CHINA_SOUTHERN', 'China Southern Cargo', '中国南方航空货运', 'airline', true, 22),
('LUFTHANSA', 'Lufthansa Cargo', '汉莎航空货运', 'airline', true, 23),
('EMIRATES', 'Emirates SkyCargo', '阿联酋航空货运', 'airline', true, 24),

-- 快递公司
('DHL', 'DHL Express', 'DHL快递', 'courier', true, 31),
('FEDEX', 'FedEx Express', 'FedEx快递', 'courier', true, 32),
('UPS', 'UPS Express', 'UPS快递', 'courier', true, 33),
('TNT', 'TNT Express', 'TNT快递', 'courier', true, 34),
('EMS', 'China Post EMS', '中国邮政EMS', 'courier', true, 35)
ON CONFLICT (code) DO NOTHING;

-- ==================== 报关文件类型数据 ====================
INSERT INTO public.customs_documents (code, name, name_cn, required, is_active, sort_order) VALUES
-- 必需文件
('INVOICE', 'Commercial Invoice', '商业发票', true, true, 1),
('PACKING_LIST', 'Packing List', '装箱单', true, true, 2),
('B_L', 'Bill of Lading', '提单', true, true, 3),
('DECLARATION', 'Customs Declaration', '报关单', true, true, 4),

-- 常用文件
('COO', 'Certificate of Origin', '原产地证书', false, true, 11),
('INSURANCE', 'Insurance Policy', '保险单', false, true, 12),
('QUALITY_CERT', 'Quality Certificate', '质量证书', false, true, 13),
('HEALTH_CERT', 'Health Certificate', '健康证书', false, true, 14),
('PHYTO_CERT', 'Phytosanitary Certificate', '植物检疫证书', false, true, 15),
('FUMIGATION', 'Fumigation Certificate', '熏蒸证书', false, true, 16),

-- 特殊文件
('LICENCE', 'Import/Export Licence', '进出口许可证', false, true, 21),
('QUOTA', 'Import Quota', '进口配额证', false, true, 22),
('INSPECTION', 'Inspection Certificate', '检验证书', false, true, 23),
('BENEFICIARY_CERT', 'Beneficiary Certificate', '受益人证书', false, true, 24),
('EMBASSY_CERT', 'Embassy Certification', '大使馆认证', false, true, 25),

-- 金融文件
('L_C', 'Letter of Credit', '信用证', false, true, 31),
('BANK_GUARANTEE', 'Bank Guarantee', '银行保函', false, true, 32),
('SWIFT', 'SWIFT Message', 'SWIFT电文', false, true, 33)
ON CONFLICT (code) DO NOTHING;
