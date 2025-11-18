-- ==================== 港口数据种子 ====================
-- 生成时间：2024-11-17
-- 包含：常用海运港口、空运港口数据

-- ==================== 中国主要港口 ====================

INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, sort_order) VALUES
-- 海运港口
('CNSHA', 'Shanghai', '上海港', 'China', '中国', 'Shanghai', 'sea_port', 1),
('CNNBO', 'Ningbo-Zhoushan', '宁波舟山港', 'China', '中国', 'Ningbo', 'sea_port', 2),
('CNSZX', 'Shenzhen', '深圳港', 'China', '中国', 'Shenzhen', 'sea_port', 3),
('CNGZH', 'Guangzhou', '广州港', 'China', '中国', 'Guangzhou', 'sea_port', 4),
('CNQIN', 'Qingdao', '青岛港', 'China', '中国', 'Qingdao', 'sea_port', 5),
('CNTXG', 'Tianjin', '天津港', 'China', '中国', 'Tianjin', 'sea_port', 6),
('CNXAM', 'Xiamen', '厦门港', 'China', '中国', 'Xiamen', 'sea_port', 7),
('CNDAL', 'Dalian', '大连港', 'China', '中国', 'Dalian', 'sea_port', 8),
('CNLYG', 'Lianyungang', '连云港', 'China', '中国', 'Lianyungang', 'sea_port', 9),
('CNNGB', 'Ningbo', '宁波港', 'China', '中国', 'Ningbo', 'sea_port', 10),

-- 空运港口
('CNPVG', 'Shanghai Pudong Airport', '上海浦东机场', 'China', '中国', 'Shanghai', 'air_port', 50),
('CNCTU', 'Chengdu Airport', '成都双流机场', 'China', '中国', 'Chengdu', 'air_port', 51),
('CNCAN', 'Guangzhou Baiyun Airport', '广州白云机场', 'China', '中国', 'Guangzhou', 'air_port', 52),
('CNPEK', 'Beijing Capital Airport', '北京首都机场', 'China', '中国', 'Beijing', 'air_port', 53),
('CNSZZ', 'Shenzhen Airport', '深圳宝安机场', 'China', '中国', 'Shenzhen', 'air_port', 54)

ON CONFLICT (code) DO NOTHING;

-- ==================== 美国主要港口 ====================

INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, sort_order) VALUES
-- 海运港口
('USLAX', 'Los Angeles', '洛杉矶港', 'United States', '美国', 'Los Angeles', 'sea_port', 100),
('USLGB', 'Long Beach', '长滩港', 'United States', '美国', 'Long Beach', 'sea_port', 101),
('USNYC', 'New York', '纽约港', 'United States', '美国', 'New York', 'sea_port', 102),
('USSAV', 'Savannah', '萨凡纳港', 'United States', '美国', 'Savannah', 'sea_port', 103),
('USSEA', 'Seattle', '西雅图港', 'United States', '美国', 'Seattle', 'sea_port', 104),
('USOAK', 'Oakland', '奥克兰港', 'United States', '美国', 'Oakland', 'sea_port', 105),
('USHOU', 'Houston', '休斯顿港', 'United States', '美国', 'Houston', 'sea_port', 106),

-- 空运港口
('USLAX', 'Los Angeles Airport', '洛杉矶机场', 'United States', '美国', 'Los Angeles', 'air_port', 150),
('USJFK', 'JFK Airport', '肯尼迪机场', 'United States', '美国', 'New York', 'air_port', 151),
('USORD', 'O''Hare Airport', '奥黑尔机场', 'United States', '美国', 'Chicago', 'air_port', 152),
('USMIA', 'Miami Airport', '迈阿密机场', 'United States', '美国', 'Miami', 'air_port', 153)

ON CONFLICT (code) DO NOTHING;

-- ==================== 欧洲主要港口 ====================

INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, sort_order) VALUES
-- 海运港口
('DEHAM', 'Hamburg', '汉堡港', 'Germany', '德国', 'Hamburg', 'sea_port', 200),
('NLRTM', 'Rotterdam', '鹿特丹港', 'Netherlands', '荷兰', 'Rotterdam', 'sea_port', 201),
('BEANR', 'Antwerp', '安特卫普港', 'Belgium', '比利时', 'Antwerp', 'sea_port', 202),
('GBFXT', 'Felixstowe', '费利克斯托港', 'United Kingdom', '英国', 'Felixstowe', 'sea_port', 203),
('GBLGP', 'London Gateway', '伦敦门户港', 'United Kingdom', '英国', 'London', 'sea_port', 204),
('FRLEH', 'Le Havre', '勒阿弗尔港', 'France', '法国', 'Le Havre', 'sea_port', 205),
('ESVLC', 'Valencia', '巴伦西亚港', 'Spain', '西班牙', 'Valencia', 'sea_port', 206),

-- 空运港口
('DEFRA', 'Frankfurt Airport', '法兰克福机场', 'Germany', '德国', 'Frankfurt', 'air_port', 250),
('GBHHR', 'Heathrow Airport', '希思罗机场', 'United Kingdom', '英国', 'London', 'air_port', 251),
('FRCDG', 'Charles de Gaulle', '戴高乐机场', 'France', '法国', 'Paris', 'air_port', 252),
('NLAMS', 'Schiphol Airport', '阿姆斯特丹机场', 'Netherlands', '荷兰', 'Amsterdam', 'air_port', 253)

ON CONFLICT (code) DO NOTHING;

-- ==================== 亚洲其他主要港口 ====================

INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, sort_order) VALUES
-- 海运港口
('SGSIN', 'Singapore', '新加坡港', 'Singapore', '新加坡', 'Singapore', 'sea_port', 300),
('HKHKG', 'Hong Kong', '香港港', 'Hong Kong', '中国香港', 'Hong Kong', 'sea_port', 301),
('KRPUS', 'Busan', '釜山港', 'South Korea', '韩国', 'Busan', 'sea_port', 302),
('JPTYO', 'Tokyo', '东京港', 'Japan', '日本', 'Tokyo', 'sea_port', 303),
('JPYOK', 'Yokohama', '横滨港', 'Japan', '日本', 'Yokohama', 'sea_port', 304),
('MYTPP', 'Port Klang', '巴生港', 'Malaysia', '马来西亚', 'Port Klang', 'sea_port', 305),
('THBKK', 'Bangkok', '曼谷港', 'Thailand', '泰国', 'Bangkok', 'sea_port', 306),
('VNSGN', 'Ho Chi Minh', '胡志明港', 'Vietnam', '越南', 'Ho Chi Minh', 'sea_port', 307),

-- 空运港口
('SGSIN', 'Changi Airport', '樟宜机场', 'Singapore', '新加坡', 'Singapore', 'air_port', 350),
('HKHKG', 'Hong Kong Airport', '香港机场', 'Hong Kong', '中国香港', 'Hong Kong', 'air_port', 351),
('JPHND', 'Haneda Airport', '羽田机场', 'Japan', '日本', 'Tokyo', 'air_port', 352),
('KRICN', 'Incheon Airport', '仁川机场', 'South Korea', '韩国', 'Seoul', 'air_port', 353)

ON CONFLICT (code) DO NOTHING;

-- ==================== 中东主要港口 ====================

INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, sort_order) VALUES
('AEJEA', 'Jebel Ali', '杰贝阿里港', 'UAE', '阿联酋', 'Dubai', 'sea_port', 400),
('AEDXB', 'Dubai Airport', '迪拜机场', 'UAE', '阿联酋', 'Dubai', 'air_port', 450)

ON CONFLICT (code) DO NOTHING;

-- ==================== 澳洲主要港口 ====================

INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, sort_order) VALUES
-- 海运港口
('AUSYD', 'Sydney', '悉尼港', 'Australia', '澳大利亚', 'Sydney', 'sea_port', 500),
('AUMEL', 'Melbourne', '墨尔本港', 'Australia', '澳大利亚', 'Melbourne', 'sea_port', 501),
('AUBNE', 'Brisbane', '布里斯班港', 'Australia', '澳大利亚', 'Brisbane', 'sea_port', 502),

-- 空运港口
('AUSYD', 'Sydney Airport', '悉尼机场', 'Australia', '澳大利亚', 'Sydney', 'air_port', 550),
('AUMEL', 'Melbourne Airport', '墨尔本机场', 'Australia', '澳大利亚', 'Melbourne', 'air_port', 551)

ON CONFLICT (code) DO NOTHING;

-- ==================== 南美主要港口 ====================

INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, sort_order) VALUES
('BRSSZ', 'Santos', '桑托斯港', 'Brazil', '巴西', 'Santos', 'sea_port', 600),
('BRGRU', 'Sao Paulo Airport', '圣保罗机场', 'Brazil', '巴西', 'Sao Paulo', 'air_port', 650)

ON CONFLICT (code) DO NOTHING;

-- 统计信息
DO $$
DECLARE
  sea_count INTEGER;
  air_count INTEGER;
  land_count INTEGER;
  total_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO sea_count FROM ports WHERE type = 'sea_port';
  SELECT COUNT(*) INTO air_count FROM ports WHERE type = 'air_port';
  SELECT COUNT(*) INTO land_count FROM ports WHERE type = 'land_port';
  SELECT COUNT(*) INTO total_count FROM ports;
  
  RAISE NOTICE '港口数据导入完成！';
  RAISE NOTICE '海运港口: % 个', sea_count;
  RAISE NOTICE '空运港口: % 个', air_count;
  RAISE NOTICE '陆运港口: % 个', land_count;
  RAISE NOTICE '总计: % 个', total_count;
END $$;
