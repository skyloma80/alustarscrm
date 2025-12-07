-- =====================================================
-- 发货管理相关配置
-- 将船公司、航空公司、货代、港口等数据存储在 app_config 表
-- =====================================================

-- 船公司列表配置
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'shipment_shipping_lines',
    '常用船公司',
    '海运发货时可选择的常用船公司列表',
    '{
        "options": [
            "COSCO (中远海运)",
            "MSC (地中海航运)",
            "MAERSK (马士基)",
            "CMA CGM (达飞)",
            "EVERGREEN (长荣)",
            "HAPAG-LLOYD (赫伯罗特)",
            "ONE (海洋网联)",
            "YANG MING (阳明海运)",
            "PIL (太平船务)",
            "ZIM (以星航运)",
            "OOCL (东方海外)",
            "HMM (现代商船)",
            "KMTC (高丽海运)",
            "WANHAI (万海航运)",
            "SITC (海丰国际)"
        ]
    }'::jsonb,
    'shipment',
    'carriers',
    true,
    false
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 航空公司列表配置
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'shipment_airlines',
    '常用航空公司',
    '空运发货时可选择的常用航空公司列表',
    '{
        "options": [
            "CA (中国国际航空)",
            "CZ (中国南方航空)",
            "MU (中国东方航空)",
            "HU (海南航空)",
            "EK (阿联酋航空)",
            "QR (卡塔尔航空)",
            "TK (土耳其航空)",
            "LH (汉莎航空)",
            "AF (法国航空)",
            "KL (荷兰皇家航空)",
            "BA (英国航空)",
            "SQ (新加坡航空)",
            "CX (国泰航空)",
            "NH (全日空)",
            "JL (日本航空)",
            "KE (大韩航空)",
            "OZ (韩亚航空)",
            "AA (美国航空)",
            "UA (美联航)",
            "DL (达美航空)",
            "FX (联邦快递)",
            "UPS (联合包裹)"
        ]
    }'::jsonb,
    'shipment',
    'carriers',
    true,
    false
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 货代公司列表配置
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'shipment_freight_forwarders',
    '常用货代公司',
    '发货时可选择的常用货代公司列表',
    '{
        "options": [
            "DHL Global Forwarding",
            "Kuehne + Nagel (德迅)",
            "DB Schenker (德铁信可)",
            "DSV",
            "Panalpina (泛亚班拿)",
            "Expeditors (康捷空)",
            "CEVA Logistics",
            "Hellmann Worldwide Logistics",
            "Agility",
            "Bolloré Logistics",
            "Nippon Express (日通)",
            "Sinotrans (中外运)",
            "COSCO Logistics",
            "Kerry Logistics (嘉里物流)",
            "SF Express (顺丰速运)",
            "ZTO Express (中通快递)",
            "YTO Express (圆通速递)"
        ]
    }'::jsonb,
    'shipment',
    'forwarders',
    true,
    false
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 中国常用港口配置（结构化数据）
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'shipment_china_ports',
    '中国常用港口',
    '海运发货时常用的中国港口（含港口代码）',
    '{
        "ports": [
            {"code": "CNSHA", "name": "Shanghai", "name_cn": "上海港", "country": "China"},
            {"code": "CNSZX", "name": "Shenzhen", "name_cn": "深圳港", "country": "China"},
            {"code": "CNNGB", "name": "Ningbo", "name_cn": "宁波港", "country": "China"},
            {"code": "CNQIN", "name": "Qingdao", "name_cn": "青岛港", "country": "China"},
            {"code": "CNTXG", "name": "Tianjin Xingang", "name_cn": "天津新港", "country": "China"},
            {"code": "CNXMN", "name": "Xiamen", "name_cn": "厦门港", "country": "China"},
            {"code": "CNGGZ", "name": "Guangzhou", "name_cn": "广州港", "country": "China"},
            {"code": "CNDLC", "name": "Dalian", "name_cn": "大连港", "country": "China"},
            {"code": "CNLYG", "name": "Lianyungang", "name_cn": "连云港", "country": "China"},
            {"code": "CNFOC", "name": "Fuzhou", "name_cn": "福州港", "country": "China"}
        ]
    }'::jsonb,
    'shipment',
    'ports',
    true,
    false
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 国际常用港口配置（结构化数据）
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'shipment_international_ports',
    '国际常用港口',
    '海运发货时常用的国际港口（含港口代码）',
    '{
        "ports": [
            {"code": "USLAX", "name": "Los Angeles", "name_cn": "洛杉矶", "country": "United States"},
            {"code": "USLGB", "name": "Long Beach", "name_cn": "长滩", "country": "United States"},
            {"code": "USNYC", "name": "New York", "name_cn": "纽约", "country": "United States"},
            {"code": "USSEA", "name": "Seattle", "name_cn": "西雅图", "country": "United States"},
            {"code": "USOAK", "name": "Oakland", "name_cn": "奥克兰", "country": "United States"},
            {"code": "NLRTM", "name": "Rotterdam", "name_cn": "鹿特丹", "country": "Netherlands"},
            {"code": "DEHAM", "name": "Hamburg", "name_cn": "汉堡", "country": "Germany"},
            {"code": "BEANR", "name": "Antwerp", "name_cn": "安特卫普", "country": "Belgium"},
            {"code": "GBFXT", "name": "Felixstowe", "name_cn": "费力克斯托", "country": "United Kingdom"},
            {"code": "SGSIN", "name": "Singapore", "name_cn": "新加坡", "country": "Singapore"},
            {"code": "HKHKG", "name": "Hong Kong", "name_cn": "香港", "country": "Hong Kong"},
            {"code": "KRPUS", "name": "Busan", "name_cn": "釜山", "country": "South Korea"},
            {"code": "JPTYO", "name": "Tokyo", "name_cn": "东京", "country": "Japan"},
            {"code": "JPYOK", "name": "Yokohama", "name_cn": "横滨", "country": "Japan"},
            {"code": "AEDXB", "name": "Dubai", "name_cn": "迪拜", "country": "UAE"}
        ]
    }'::jsonb,
    'shipment',
    'ports',
    true,
    false
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 中国常用机场配置（结构化数据）
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'shipment_china_airports',
    '中国常用机场',
    '空运发货时常用的中国机场（含ICAO代码）',
    '{
        "airports": [
            {"code": "ZBAA", "name": "Beijing Capital", "name_cn": "北京首都", "city": "Beijing"},
            {"code": "ZBAD", "name": "Beijing Daxing", "name_cn": "北京大兴", "city": "Beijing"},
            {"code": "ZSPD", "name": "Shanghai Pudong", "name_cn": "上海浦东", "city": "Shanghai"},
            {"code": "ZSSS", "name": "Shanghai Hongqiao", "name_cn": "上海虹桥", "city": "Shanghai"},
            {"code": "ZGGG", "name": "Guangzhou Baiyun", "name_cn": "广州白云", "city": "Guangzhou"},
            {"code": "ZGSZ", "name": "Shenzhen Baoan", "name_cn": "深圳宝安", "city": "Shenzhen"},
            {"code": "ZUUU", "name": "Chengdu Shuangliu", "name_cn": "成都双流", "city": "Chengdu"},
            {"code": "ZYTX", "name": "Wuhan Tianhe", "name_cn": "武汉天河", "city": "Wuhan"},
            {"code": "ZLXY", "name": "Xian Xianyang", "name_cn": "西安咸阳", "city": "Xian"},
            {"code": "ZHHH", "name": "Hangzhou Xiaoshan", "name_cn": "杭州萧山", "city": "Hangzhou"}
        ]
    }'::jsonb,
    'shipment',
    'airports',
    true,
    false
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 国际常用机场配置（结构化数据）
INSERT INTO "public"."app_config" (
    config_key,
    config_name,
    config_description,
    config_value,
    config_type,
    config_group,
    is_active,
    is_required
) VALUES (
    'shipment_international_airports',
    '国际常用机场',
    '空运发货时常用的国际机场（含ICAO代码）',
    '{
        "airports": [
            {"code": "KLAX", "name": "Los Angeles", "name_cn": "洛杉矶", "city": "Los Angeles"},
            {"code": "KSFO", "name": "San Francisco", "name_cn": "旧金山", "city": "San Francisco"},
            {"code": "KJFK", "name": "New York JFK", "name_cn": "纽约肯尼迪", "city": "New York"},
            {"code": "KORD", "name": "Chicago OHare", "name_cn": "芝加哥", "city": "Chicago"},
            {"code": "EGLL", "name": "London Heathrow", "name_cn": "伦敦希思罗", "city": "London"},
            {"code": "LFPG", "name": "Paris CDG", "name_cn": "巴黎戴高乐", "city": "Paris"},
            {"code": "EDDF", "name": "Frankfurt", "name_cn": "法兰克福", "city": "Frankfurt"},
            {"code": "EHAM", "name": "Amsterdam", "name_cn": "阿姆斯特丹", "city": "Amsterdam"},
            {"code": "WSSS", "name": "Singapore Changi", "name_cn": "新加坡樟宜", "city": "Singapore"},
            {"code": "VHHH", "name": "Hong Kong", "name_cn": "香港", "city": "Hong Kong"},
            {"code": "RJTT", "name": "Tokyo Narita", "name_cn": "东京成田", "city": "Tokyo"},
            {"code": "RKSI", "name": "Seoul Incheon", "name_cn": "首尔仁川", "city": "Seoul"},
            {"code": "OMDB", "name": "Dubai", "name_cn": "迪拜", "city": "Dubai"},
            {"code": "YSSY", "name": "Sydney", "name_cn": "悉尼", "city": "Sydney"}
        ]
    }'::jsonb,
    'shipment',
    'airports',
    true,
    false
)
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 验证插入的配置
SELECT 
    config_key,
    config_name,
    config_type,
    config_group,
    jsonb_array_length(config_value->'options') as options_count,
    is_active
FROM "public"."app_config"
WHERE config_key LIKE 'shipment_%'
ORDER BY config_key;
