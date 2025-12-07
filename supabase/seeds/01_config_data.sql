-- AluStars 配置数据种子文件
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
-- 注意：incoterms 表已迁移到常量 (lib/constants/trade-standards.ts)

-- ==================== 运输方式数据 ====================
-- 注意：shipping_methods 表已迁移到常量 (lib/constants/trade-standards.ts)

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
-- 注意：packing_types 表已迁移到常量 (lib/constants/trade-standards.ts)

-- ==================== 集装箱类型数据 ====================
-- 注意：container_types 表已迁移到常量 (lib/constants/trade-standards.ts)

-- ==================== 计量单位数据 ====================
-- 注意：units_of_measurement 表已迁移到常量 (lib/constants/trade-standards.ts)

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
-- 注意：trade_types 表已迁移到常量 (lib/constants/trade-standards.ts)

-- ==================== 保险类型数据 ====================
-- 注意：insurance_types 表已迁移到常量 (lib/constants/trade-standards.ts)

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
-- 注意：customs_documents 表已删除（未使用）
-- 如需报关文件配置，建议使用常量或 app_config
