-- =====================================================
-- 服务供应商系统 - 示例数据
-- 创建时间: 2024-11-17
-- 说明: 为各类服务供应商表插入示例数据
-- =====================================================

-- 1. 物流服务商示例数据
-- =====================================================
INSERT INTO logistics_providers (
    company_name, company_code, short_name,
    contact_person, contact_title, email, phone, mobile, wechat_id,
    address,
    service_types, service_areas, transport_modes,
    has_own_fleet, vehicle_types, special_vehicles,
    has_warehouse, warehouse_area, warehouse_locations,
    rating, review_count, total_orders, on_time_rate,
    payment_terms, status, is_preferred, tags
) VALUES
(
    '上海顺达物流有限公司', 'SD-LOGISTICS-001', '顺达物流',
    '张经理', '业务经理', 'zhang@shundaexpress.com', '021-12345678', '13812345678', 'zhang_logistics',
    '上海市浦东新区外高桥保税区',
    ARRAY['DOMESTIC_TRUCK', 'WAREHOUSE', 'LOADING', 'PORT_SERVICE'],
    ARRAY['Shanghai-Ningbo', 'Shanghai-Suzhou', 'Shanghai-Hangzhou'],
    ARRAY['TRUCK', 'VAN', 'CONTAINER_TRUCK'],
    true, ARRAY['4.2M', '6.8M', '9.6M', '13M', '17.5M'], ARRAY['TAIL_LIFT', 'FLATBED'],
    true, 5000.00, ARRAY['上海浦东', '上海虹桥'],
    4.5, 156, 1280, 95.80,
    '月结30天', 'ACTIVE', true, ARRAY['推荐', '自有车队', '仓储']
),
(
    '宁波港口物流集团', 'NB-PORT-LOGISTICS', '宁波港物流',
    '李主管', '物流主管', 'li@nbport-logistics.com', '0574-87654321', '13698765432', 'li_nbport',
    '浙江省宁波市北仑区港口大道',
    ARRAY['PORT_SERVICE', 'DOMESTIC_TRUCK', 'WAREHOUSE'],
    ARRAY['Ningbo-Shanghai', 'Ningbo-Hangzhou'],
    ARRAY['TRUCK', 'CONTAINER_TRUCK'],
    true, ARRAY['9.6M', '13M', '17.5M'], ARRAY['CONTAINER'],
    true, 8000.00, ARRAY['宁波北仑港', '宁波梅山港'],
    4.3, 98, 856, 92.50,
    '现结', 'ACTIVE', true, ARRAY['港口服务', '大型仓库']
),
(
    '广州快捷运输公司', 'GZ-EXPRESS-TRANS', '广州快捷',
    '王队长', '车队长', 'wang@gzexpress.com', '020-88888888', '13800138000', 'wang_express',
    '广东省广州市黄埔区开发区',
    ARRAY['DOMESTIC_TRUCK', 'LOADING'],
    ARRAY['Guangzhou-Shenzhen', 'Guangzhou-Foshan', 'Guangzhou-Dongguan'],
    ARRAY['TRUCK', 'VAN'],
    true, ARRAY['4.2M', '6.8M', '9.6M'], ARRAY['TAIL_LIFT', 'REFRIGERATED'],
    false, NULL, NULL,
    4.2, 67, 542, 89.30,
    '现结', 'ACTIVE', false, ARRAY['快速响应']
);

-- 2. 质检机构示例数据
-- =====================================================
INSERT INTO inspection_agencies (
    agency_name, agency_code, short_name,
    contact_person, contact_title, email, phone, mobile, wechat_id,
    address, website,
    certifications, license_number, license_expire_date,
    inspection_types, industry_focus, test_capabilities,
    service_countries, service_cities,
    has_lab, lab_locations, lab_certifications,
    rating, review_count, total_inspections, pass_rate,
    typical_cost_range, payment_terms,
    status, is_preferred, tags
) VALUES
(
    'SGS通标标准技术服务有限公司', 'SGS-CHINA', 'SGS',
    '陈工', '高级检验师', 'chen@sgs.com', '021-33333333', '13911111111', 'sgs_chen',
    '上海市徐汇区漕溪北路', 'https://www.sgs.com.cn',
    ARRAY['ISO17020', 'ISO17025', 'CNAS', 'UKAS', 'ILAC'],
    '91310000607400000X', '2028-12-31',
    ARRAY['PRE_PRODUCTION', 'DURING_PRODUCTION', 'PRE_SHIPMENT', 'LOADING_SUPERVISION', 'FACTORY_AUDIT'],
    ARRAY['ELECTRONICS', 'TEXTILE', 'MACHINERY', 'TOYS', 'FURNITURE', 'FOOD'],
    ARRAY['ELECTRICAL', 'MECHANICAL', 'CHEMICAL', 'MATERIAL', 'RELIABILITY'],
    ARRAY['China', 'Vietnam', 'Bangladesh', 'India', 'Thailand'],
    ARRAY['上海', '深圳', '广州', '宁波', '青岛', '天津'],
    true, ARRAY['上海', '深圳', '广州'], ARRAY['CNAS', 'UKAS'],
    4.8, 2340, 18560, 87.50,
    '¥1,500 - ¥8,000/次', '月结30天',
    'ACTIVE', true, ARRAY['国际权威', '全球网络', '实验室认证']
),
(
    '天祥质量技术服务有限公司', 'ITS-CHINA', 'ITS',
    '刘工', '检验经理', 'liu@intertek.com', '0755-26666666', '13822222222', 'its_liu',
    '深圳市南山区科技园', 'https://www.intertek.com.cn',
    ARRAY['ISO17020', 'CNAS', 'UKAS'],
    '914403001234567890', '2027-06-30',
    ARRAY['PRE_SHIPMENT', 'LOADING_SUPERVISION', 'FACTORY_AUDIT'],
    ARRAY['ELECTRONICS', 'MACHINERY', 'TOYS', 'COSMETICS'],
    ARRAY['ELECTRICAL', 'MECHANICAL', 'CHEMICAL'],
    ARRAY['China', 'Vietnam', 'Indonesia'],
    ARRAY['深圳', '东莞', '广州', '佛山', '中山'],
    true, ARRAY['深圳', '东莞'], ARRAY['CNAS'],
    4.6, 1580, 12340, 85.20,
    '¥1,200 - ¥6,000/次', '月结30天',
    'ACTIVE', true, ARRAY['快速响应', '电子产品专业']
),
(
    '中国检验认证集团', 'CCIC-GROUP', 'CCIC',
    '周主任', '检验主任', 'zhou@ccic.com', '010-88888888', '13900000000', 'ccic_zhou',
    '北京市朝阳区西坝河东里', 'https://www.ccic.com',
    ARRAY['ISO17020', 'CNAS'],
    '911100007100000000', '2029-12-31',
    ARRAY['PRE_PRODUCTION', 'DURING_PRODUCTION', 'PRE_SHIPMENT', 'FACTORY_AUDIT'],
    ARRAY['TEXTILE', 'FOOD', 'AGRICULTURE', 'MACHINERY'],
    ARRAY['CHEMICAL', 'MATERIAL', 'FOOD_SAFETY'],
    ARRAY['China'],
    ARRAY['北京', '上海', '广州', '深圳', '宁波', '青岛', '天津', '大连'],
    true, ARRAY['北京', '上海', '广州'], ARRAY['CNAS'],
    4.4, 980, 8560, 88.90,
    '¥1,000 - ¥5,000/次', '月结45天',
    'ACTIVE', false, ARRAY['国有企业', '覆盖全国']
);

-- 3. 保险公司示例数据
-- =====================================================
INSERT INTO insurance_companies (
    company_name, company_code, short_name,
    contact_person, contact_title, email, phone, mobile, wechat_id,
    address, website,
    license_number, registration_capital, solvency_ratio,
    insurance_types, coverage_types, coverage_areas,
    max_coverage_amount, min_premium, typical_premium_rate,
    claim_settlement_period, claim_settlement_rate,
    rating, review_count, total_policies,
    payment_terms, status, is_preferred, tags
) VALUES
(
    '中国人民财产保险股份有限公司', 'PICC-CARGO', '人保财险',
    '赵经理', '货运险部经理', 'zhao@picc.com.cn', '021-95518', '13700000001', 'picc_zhao',
    '上海市黄浦区中山东一路', 'https://www.epicc.com.cn',
    '000000000001', 30618000000.00, 278.50,
    ARRAY['CARGO_INSURANCE', 'CREDIT_INSURANCE', 'LIABILITY_INSURANCE'],
    ARRAY['ALL_RISKS', 'WPA', 'FPA', 'WAR_RISK', 'SRCC', 'THEFT'],
    ARRAY['WORLDWIDE'],
    100000000.00, 100.00, '0.1% - 0.5%',
    30, 98.50,
    4.7, 1560, 45680,
    '月结30天', 'ACTIVE', true, ARRAY['国企', '赔付快', '全球承保']
),
(
    '中国太平洋财产保险股份有限公司', 'CPIC-CARGO', '太平洋保险',
    '孙经理', '国际部经理', 'sun@cpic.com.cn', '021-95500', '13800000002', 'cpic_sun',
    '上海市浦东新区银城中路', 'https://www.cpic.com.cn',
    '000000000002', 21253000000.00, 265.30,
    ARRAY['CARGO_INSURANCE', 'LIABILITY_INSURANCE'],
    ARRAY['ALL_RISKS', 'WPA', 'FPA', 'WAR_RISK'],
    ARRAY['WORLDWIDE', 'ASIA', 'EUROPE', 'AMERICAS'],
    50000000.00, 80.00, '0.12% - 0.6%',
    25, 97.80,
    4.6, 980, 32450,
    '月结30天', 'ACTIVE', true, ARRAY['快速理赔', '服务优质']
),
(
    '安盛天平财产保险股份有限公司', 'AXA-CARGO', '安盛天平',
    '马女士', '业务总监', 'ma@axa-tianping.cn', '021-400-123-456', '13900000003', 'axa_ma',
    '上海市静安区南京西路', 'https://www.axa-tianping.com',
    '000000000003', 2000000000.00, 245.60,
    ARRAY['CARGO_INSURANCE'],
    ARRAY['ALL_RISKS', 'WPA', 'FPA'],
    ARRAY['WORLDWIDE', 'ASIA', 'EUROPE'],
    20000000.00, 50.00, '0.15% - 0.7%',
    20, 96.50,
    4.5, 560, 18900,
    '月结30天', 'ACTIVE', false, ARRAY['外资', '专业货运险']
);

-- 4. 报关行示例数据
-- =====================================================
INSERT INTO customs_brokers (
    broker_name, broker_code, short_name,
    contact_person, contact_title, email, phone, mobile, wechat_id,
    address, website,
    customs_code, license_number, license_expire_date, aeo_certification,
    service_ports, service_types, licensed_products,
    special_capabilities, has_inspection_service, has_fumigation_service,
    has_eport, has_customs_system,
    rating, review_count, total_declarations, clearance_time_avg,
    typical_fee_range, payment_terms,
    status, is_preferred, tags
) VALUES
(
    '上海外港报关有限公司', 'SH-WG-CUSTOMS', '外港报关',
    '胡经理', '报关经理', 'hu@waigangcustoms.com', '021-58888888', '13611111111', 'customs_hu',
    '上海市浦东新区外高桥保税区', 'https://www.waigangcustoms.com',
    '3122960000', '沪关证字第0001号', '2026-12-31', 'ADVANCED',
    ARRAY['Shanghai', 'Ningbo', 'Suzhou'],
    ARRAY['EXPORT', 'IMPORT', 'TRANSIT', 'BONDED'],
    ARRAY['GENERAL', 'DANGEROUS', 'FOOD', 'MEDICAL', 'COSMETICS', 'ELECTRONICS'],
    ARRAY['DRAWBACK', 'BONDED_WAREHOUSE', 'FREE_TRADE_ZONE', 'CROSS_BORDER_ECOMMERCE'],
    true, true,
    true, true,
    4.8, 890, 23450, 6,
    '¥300 - ¥1,500/票', '月结30天',
    'ACTIVE', true, ARRAY['AEO高级认证', '全品类', '快速通关']
),
(
    '深圳市华运报关行', 'SZ-HY-CUSTOMS', '华运报关',
    '林经理', '业务经理', 'lin@huayun-customs.com', '0755-82888888', '13522222222', 'customs_lin',
    '深圳市罗湖区人民南路', NULL,
    '4403960000', '深关证字第0088号', '2027-06-30', 'GENERAL',
    ARRAY['Shenzhen', 'Guangzhou', 'Hongkong'],
    ARRAY['EXPORT', 'IMPORT'],
    ARRAY['GENERAL', 'ELECTRONICS', 'MACHINERY'],
    ARRAY['DRAWBACK', 'CROSS_BORDER_ECOMMERCE'],
    true, false,
    true, true,
    4.5, 560, 15680, 8,
    '¥280 - ¥1,200/票', '月结30天',
    'ACTIVE', true, ARRAY['AEO认证', '电子产品专业']
),
(
    '宁波港报关有限公司', 'NB-PORT-CUSTOMS', '宁波港报关',
    '徐主任', '报关主任', 'xu@nbport-customs.com', '0574-86666666', '13633333333', 'customs_xu',
    '浙江省宁波市北仑区港口大道', NULL,
    '3302960000', '甬关证字第0023号', '2026-03-31', 'GENERAL',
    ARRAY['Ningbo', 'Shanghai'],
    ARRAY['EXPORT', 'IMPORT', 'TRANSIT'],
    ARRAY['GENERAL', 'MACHINERY', 'TEXTILE'],
    ARRAY['BONDED_WAREHOUSE'],
    true, true,
    true, false,
    4.3, 340, 9870, 10,
    '¥250 - ¥1,000/票', '月结45天',
    'ACTIVE', false, ARRAY['港口直属', '价格优惠']
);

-- 5. 国际货运代理示例数据
-- =====================================================
INSERT INTO freight_forwarders (
    company_name, company_code, short_name,
    contact_person, contact_title, email, phone, mobile, wechat_id,
    address, website,
    license_number, nvocc_license, iata_code, fmc_license,
    transport_modes, shipping_lines, airlines, service_routes,
    main_ports, has_port_agent,
    has_customs_clearance, has_warehouse, warehouse_locations,
    has_trucking, has_insurance, has_consolidation,
    tracking_system_url, has_api,
    rating, review_count, total_shipments, on_time_rate,
    payment_terms, credit_limit,
    status, is_preferred, tags
) VALUES
(
    '中国外运股份有限公司', 'SINOTRANS', '中国外运',
    '钱总', '业务总监', 'qian@sinotrans.com', '021-65666666', '13744444444', 'sinotrans_qian',
    '上海市虹口区东大名路', 'https://www.sinotrans.com',
    '货代字第001号', 'MOC-NV00001', NULL, 'FMC-000001',
    ARRAY['SEA_FCL', 'SEA_LCL', 'AIR', 'EXPRESS', 'RAIL', 'MULTIMODAL'],
    ARRAY['MAERSK', 'MSC', 'COSCO', 'CMA', 'EVERGREEN', 'OOCL', 'HAPAG'],
    ARRAY['CA', 'MU', 'CZ', 'HU'],
    ARRAY['China-USA', 'China-Europe', 'China-Southeast_Asia', 'China-Middle_East', 'China-Africa'],
    ARRAY['Shanghai', 'Ningbo', 'Shenzhen', 'Guangzhou', 'Qingdao', 'Tianjin', 'Dalian', 'Xiamen'],
    true,
    true, true, ARRAY['上海', '深圳', '宁波', '青岛'],
    true, true, true,
    'https://track.sinotrans.com', true,
    4.7, 2340, 125600, 94.50,
    '月结60天', 5000000.00,
    'ACTIVE', true, ARRAY['国企', '全球网络', '一站式服务']
),
(
    '上海锦程国际物流集团股份有限公司', 'JCTRANS', '锦程物流',
    '吴经理', '海运部经理', 'wu@jctrans.com', '021-61666666', '13855555555', 'jctrans_wu',
    '上海市浦东新区世纪大道', 'https://www.jctrans.com',
    '货代字第128号', 'MOC-NV00128', NULL, 'FMC-000128',
    ARRAY['SEA_FCL', 'SEA_LCL', 'AIR'],
    ARRAY['MSC', 'CMA', 'COSCO', 'EVERGREEN', 'ONE'],
    ARRAY['CA', 'MU'],
    ARRAY['China-USA', 'China-Europe', 'China-Southeast_Asia'],
    ARRAY['Shanghai', 'Ningbo', 'Shenzhen'],
    true,
    true, true, ARRAY['上海', '深圳'],
    true, false, true,
    'https://track.jctrans.com', true,
    4.5, 1560, 78900, 92.30,
    '月结45天', 2000000.00,
    'ACTIVE', true, ARRAY['上市公司', '价格优势']
),
(
    '深圳市嘉利国际货运代理有限公司', 'SZ-JIALI', '嘉利货代',
    '郑经理', '操作经理', 'zheng@jiali-freight.com', '0755-83888888', '13966666666', 'jiali_zheng',
    '深圳市福田区福华路', NULL,
    '货代字第568号', 'MOC-NV00568', 'JL8888', NULL,
    ARRAY['SEA_FCL', 'AIR', 'EXPRESS'],
    ARRAY['MSC', 'CMA', 'ONE', 'PIL'],
    ARRAY['CA', 'CZ', 'HU', 'MF'],
    ARRAY['China-USA', 'China-Europe', 'China-Southeast_Asia'],
    ARRAY['Shenzhen', 'Guangzhou', 'Hongkong'],
    true,
    false, false, NULL,
    false, false, false,
    NULL, false,
    4.2, 680, 34560, 88.70,
    '月结30天', 500000.00,
    'ACTIVE', false, ARRAY['快件专业', '美线优势']
);

-- =====================================================
-- 6. 服务询价记录示例数据
-- =====================================================

-- 国内物流询价示例
INSERT INTO service_inquiry_records (
    inquiry_number, project_id, service_category, provider_type, provider_id, provider_name, contact_person,
    inquiry_type, inquiry_details, contact_method, recipient_email, status, quoted_amount, quoted_currency, 
    quoted_amount_cny, validity_period, payment_terms, lead_time
) VALUES (
    'INQ-LOG-202411-00001', 
    NULL,
    'LOGISTICS', 'logistics_providers', 
    (SELECT id FROM logistics_providers WHERE company_code = 'SD-LOGISTICS-001'),
    '上海顺达物流有限公司', '张经理',
    'DOMESTIC_TRANSPORT',
    '{
        "pickup_address": "上海市松江区XXX工厂",
        "delivery_address": "上海港外高桥港区",
        "cargo_info": {
            "total_weight": 15000,
            "total_volume": 28.5,
            "package_count": 50,
            "cargo_type": "GENERAL",
            "special_requirements": ["需要尾板车", "工作日装货"]
        },
        "required_services": ["PICKUP", "DELIVERY", "LOADING"],
        "preferred_date": "2024-12-01",
        "urgency": "NORMAL"
    }'::jsonb,
    'EMAIL', 'zhang@shundaexpress.com', 'QUOTED',
    3500.00, 'CNY', 3500.00, 7, '月结30天', 1
);

-- 质检询价示例
INSERT INTO service_inquiry_records (
    inquiry_number, project_id, service_category, provider_type, provider_id, provider_name, contact_person,
    inquiry_type, inquiry_details, contact_method, recipient_email, status, quoted_amount, quoted_currency,
    quoted_amount_cny, validity_period, payment_terms, lead_time
) VALUES (
    'INQ-INS-202411-00001',
    NULL,
    'INSPECTION', 'inspection_agencies',
    (SELECT id FROM inspection_agencies WHERE agency_code = 'SGS-CHINA'),
    'SGS通标标准技术服务有限公司', '陈工',
    'PRE_SHIPMENT',
    '{
        "product_category": "ELECTRONICS",
        "inspection_standards": ["IEC", "CE", "RoHS"],
        "sample_quantity": 100,
        "inspection_location": "广州市白云区XXX工厂",
        "inspection_items": [
            "外观检验",
            "功能测试",
            "包装检验",
            "装箱检验",
            "标识检查"
        ],
        "report_requirements": "中英文报告，带照片",
        "inspection_date": "2024-12-05",
        "product_details": "LED灯具，100箱，每箱50个"
    }'::jsonb,
    'EMAIL', 'chen@sgs.com', 'QUOTED',
    4500.00, 'CNY', 4500.00, 30, '月结30天', 3
);

-- 保险询价示例
INSERT INTO service_inquiry_records (
    inquiry_number, project_id, service_category, provider_type, provider_id, provider_name, contact_person,
    inquiry_type, inquiry_details, contact_method, recipient_email, status, quoted_amount, quoted_currency,
    quoted_amount_cny, exchange_rate, validity_period, payment_terms
) VALUES (
    'INQ-INR-202411-00001',
    NULL,
    'INSURANCE', 'insurance_companies',
    (SELECT id FROM insurance_companies WHERE company_code = 'PICC-CARGO'),
    '中国人民财产保险股份有限公司', '赵经理',
    'CARGO_INSURANCE',
    '{
        "cargo_value": 50000,
        "cargo_value_currency": "USD",
        "cargo_description": "电子产品 - LED灯具",
        "route": "Shanghai - Los Angeles",
        "transport_mode": "SEA",
        "incoterm": "CIF",
        "required_coverage": ["ALL_RISKS", "WAR_RISK"],
        "container_type": "40HQ",
        "estimated_shipping_date": "2024-12-10",
        "vessel_name": "COSCO SHIPPING",
        "policy_requirements": "按发票金额110%投保"
    }'::jsonb,
    'EMAIL', 'zhao@picc.com.cn', 'QUOTED',
    60.00, 'USD', 432.00, 7.2000, 30, '随单支付'
);

-- =====================================================
-- 7. 数据统计信息输出
-- =====================================================

DO $$
DECLARE
    logistics_count INTEGER;
    inspection_count INTEGER;
    insurance_count INTEGER;
    customs_count INTEGER;
    freight_count INTEGER;
    inquiry_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO logistics_count FROM logistics_providers;
    SELECT COUNT(*) INTO inspection_count FROM inspection_agencies;
    SELECT COUNT(*) INTO insurance_count FROM insurance_companies;
    SELECT COUNT(*) INTO customs_count FROM customs_brokers;
    SELECT COUNT(*) INTO freight_count FROM freight_forwarders;
    SELECT COUNT(*) INTO inquiry_count FROM service_inquiry_records;
    
    RAISE NOTICE '==============================================';
    RAISE NOTICE '服务供应商系统 - 数据导入完成';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '物流服务商: % 条记录', logistics_count;
    RAISE NOTICE '质检机构: % 条记录', inspection_count;
    RAISE NOTICE '保险公司: % 条记录', insurance_count;
    RAISE NOTICE '报关行: % 条记录', customs_count;
    RAISE NOTICE '国际货代: % 条记录', freight_count;
    RAISE NOTICE '询价记录: % 条记录', inquiry_count;
    RAISE NOTICE '==============================================';
END $$;
