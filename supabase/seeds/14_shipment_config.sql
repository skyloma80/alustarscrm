-- =====================================================
-- 发货管理配置种子数据
-- 包含船公司、航空公司、货代、港口、机场等常用选项
-- =====================================================

-- 船公司列表
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active,
  is_required,
  created_at, 
  updated_at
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
  false,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 航空公司列表
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active,
  is_required,
  created_at, 
  updated_at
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
  false,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 货代公司列表
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active,
  is_required,
  created_at, 
  updated_at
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
  false,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 中国港口列表
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active,
  is_required,
  created_at, 
  updated_at
) VALUES (
  'shipment_china_ports',
  '中国主要港口',
  '海运发货时可选择的中国主要港口列表',
  '{
    "options": [
      "Shanghai, China (上海港)",
      "Ningbo, China (宁波港)",
      "Lianyungang, China (连云港)",
      "Nantong, China (南通港)",
      "Zhoushan, China (舟山港)",
      "Wenzhou, China (温州港)",
      "Taizhou, China (台州港)",
      "Shenzhen, China (深圳港)",
      "Guangzhou, China (广州港)",
      "Zhuhai, China (珠海港)",
      "Shantou, China (汕头港)",
      "Xiamen, China (厦门港)",
      "Fuzhou, China (福州港)",
      "Haikou, China (海口港)",
      "Tianjin, China (天津港)",
      "Qingdao, China (青岛港)",
      "Yantai, China (烟台港)",
      "Weihai, China (威海港)",
      "Rizhao, China (日照港)",
      "Dalian, China (大连港)",
      "Yingkou, China (营口港)",
      "Dandong, China (丹东港)"
    ]
  }'::jsonb,
  'shipment',
  'ports',
  true,
  false,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 国际港口列表
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active,
  is_required,
  created_at, 
  updated_at
) VALUES (
  'shipment_international_ports',
  '国际主要港口',
  '海运发货时可选择的国际主要港口列表',
  '{
    "options": [
      "Los Angeles, USA (洛杉矶)",
      "Long Beach, USA (长滩)",
      "Oakland, USA (奥克兰)",
      "Seattle, USA (西雅图)",
      "New York, USA (纽约)",
      "Savannah, USA (萨凡纳)",
      "Houston, USA (休斯顿)",
      "Vancouver, Canada (温哥华)",
      "Montreal, Canada (蒙特利尔)",
      "Rotterdam, Netherlands (鹿特丹)",
      "Hamburg, Germany (汉堡)",
      "Antwerp, Belgium (安特卫普)",
      "Le Havre, France (勒阿弗尔)",
      "Felixstowe, UK (费力克斯托)",
      "Southampton, UK (南安普顿)",
      "Barcelona, Spain (巴塞罗那)",
      "Piraeus, Greece (比雷埃夫斯)",
      "Singapore (新加坡)",
      "Hong Kong, China (香港)",
      "Busan, South Korea (釜山)",
      "Tokyo, Japan (东京)",
      "Yokohama, Japan (横滨)",
      "Kobe, Japan (神户)",
      "Bangkok, Thailand (曼谷)",
      "Jakarta, Indonesia (雅加达)",
      "Manila, Philippines (马尼拉)",
      "Dubai, UAE (迪拜)",
      "Sydney, Australia (悉尼)",
      "Melbourne, Australia (墨尔本)",
      "Auckland, New Zealand (奥克兰)"
    ]
  }'::jsonb,
  'shipment',
  'ports',
  true,
  false,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 中国机场列表
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active,
  is_required,
  created_at, 
  updated_at
) VALUES (
  'shipment_china_airports',
  '中国主要机场',
  '空运发货时可选择的中国主要机场列表（含ICAO代码）',
  '{
    "options": [
      "ZBAA - Beijing Capital (北京首都)",
      "ZBAD - Beijing Daxing (北京大兴)",
      "ZSPD - Shanghai Pudong (上海浦东)",
      "ZSSS - Shanghai Hongqiao (上海虹桥)",
      "ZGGG - Guangzhou Baiyun (广州白云)",
      "ZGSZ - Shenzhen Bao''an (深圳宝安)",
      "ZUUU - Chengdu Shuangliu (成都双流)",
      "ZUCK - Chengdu Tianfu (成都天府)",
      "ZYTX - Wuhan Tianhe (武汉天河)",
      "ZLXY - Xi''an Xianyang (西安咸阳)",
      "ZHHH - Hangzhou Xiaoshan (杭州萧山)",
      "ZSQD - Qingdao Liuting (青岛流亭)",
      "ZSNJ - Nanjing Lukou (南京禄口)",
      "ZSWZ - Wenzhou Longwan (温州龙湾)",
      "ZSCN - Zhengzhou Xinzheng (郑州新郑)",
      "ZYTL - Changsha Huanghua (长沙黄花)"
    ]
  }'::jsonb,
  'shipment',
  'airports',
  true,
  false,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 国际机场列表
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active,
  is_required,
  created_at, 
  updated_at
) VALUES (
  'shipment_international_airports',
  '国际主要机场',
  '空运发货时可选择的国际主要机场列表（含ICAO代码）',
  '{
    "options": [
      "KLAX - Los Angeles (洛杉矶)",
      "KSFO - San Francisco (旧金山)",
      "KORD - Chicago O''Hare (芝加哥)",
      "KJFK - New York JFK (纽约肯尼迪)",
      "KEWR - Newark (纽瓦克)",
      "KMEM - Memphis (孟菲斯)",
      "KCVG - Cincinnati (辛辛那提)",
      "KATL - Atlanta (亚特兰大)",
      "KDFW - Dallas (达拉斯)",
      "CYYZ - Toronto Pearson (多伦多)",
      "CYVR - Vancouver (温哥华)",
      "EGLL - London Heathrow (伦敦希思罗)",
      "LFPG - Paris CDG (巴黎戴高乐)",
      "EDDF - Frankfurt (法兰克福)",
      "EHAM - Amsterdam (阿姆斯特丹)",
      "LEMD - Madrid (马德里)",
      "LIRF - Rome Fiumicino (罗马)",
      "LTBA - Istanbul Atatürk (伊斯坦布尔)",
      "WSSS - Singapore Changi (新加坡樟宜)",
      "VHHH - Hong Kong (香港)",
      "RJTT - Tokyo Narita (东京成田)",
      "RJAA - Tokyo Haneda (东京羽田)",
      "RKSI - Seoul Incheon (首尔仁川)",
      "VTBS - Bangkok Suvarnabhumi (曼谷)",
      "OMDB - Dubai (迪拜)",
      "VDPP - Phnom Penh (金边)",
      "YSSY - Sydney (悉尼)",
      "YMML - Melbourne (墨尔本)"
    ]
  }'::jsonb,
  'shipment',
  'airports',
  true,
  false,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 验证插入的数据
SELECT 
  config_key,
  config_name,
  config_type,
  config_group,
  jsonb_array_length(config_value->'options') as options_count,
  is_active,
  created_at
FROM app_config 
WHERE config_key LIKE 'shipment_%'
ORDER BY config_key;
