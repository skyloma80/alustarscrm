-- 添加常用港口数据
-- 包含中国主要港口和国际主要港口
-- 使用 ON CONFLICT 避免重复插入

-- 中国主要港口
INSERT INTO "public"."ports" (code, name, name_cn, country, country_cn, city, type, is_active, sort_order) VALUES
-- 华东地区
('CNSHA', 'Shanghai', '上海港', 'China', '中国', 'Shanghai', 'Sea Port', true, 1),
('CNNGB', 'Ningbo', '宁波港', 'China', '中国', 'Ningbo', 'Sea Port', true, 2),
('CNLYG', 'Lianyungang', '连云港', 'China', '中国', 'Lianyungang', 'Sea Port', true, 3),

-- 华南地区
('CNSHK', 'Shenzhen/Shekou', '深圳/蛇口', 'China', '中国', 'Shenzhen', 'Sea Port', true, 4),
('CNCAN', 'Guangzhou', '广州港', 'China', '中国', 'Guangzhou', 'Sea Port', true, 5),
('CNFOC', 'Fuzhou', '福州港', 'China', '中国', 'Fuzhou', 'Sea Port', true, 6),
('CNXMN', 'Xiamen', '厦门港', 'China', '中国', 'Xiamen', 'Sea Port', true, 7),

-- 华北地区
('CNTXG', 'Tianjin', '天津港', 'China', '中国', 'Tianjin', 'Sea Port', true, 8),
('CNTAO', 'Qingdao', '青岛港', 'China', '中国', 'Qingdao', 'Sea Port', true, 9),
('CNDLC', 'Dalian', '大连港', 'China', '中国', 'Dalian', 'Sea Port', true, 10),

-- 美国主要港口
('USLAX', 'Los Angeles', '洛杉矶港', 'United States', '美国', 'Los Angeles', 'Sea Port', true, 20),
('USLGB', 'Long Beach', '长滩港', 'United States', '美国', 'Long Beach', 'Sea Port', true, 21),
('USNYC', 'New York', '纽约港', 'United States', '美国', 'New York', 'Sea Port', true, 22),
('USSEA', 'Seattle', '西雅图港', 'United States', '美国', 'Seattle', 'Sea Port', true, 23),
('USOAK', 'Oakland', '奥克兰港', 'United States', '美国', 'Oakland', 'Sea Port', true, 24),
('USSAV', 'Savannah', '萨凡纳港', 'United States', '美国', 'Savannah', 'Sea Port', true, 25),

-- 欧洲主要港口
('NLRTM', 'Rotterdam', '鹿特丹港', 'Netherlands', '荷兰', 'Rotterdam', 'Sea Port', true, 30),
('DEHAM', 'Hamburg', '汉堡港', 'Germany', '德国', 'Hamburg', 'Sea Port', true, 31),
('BEANR', 'Antwerp', '安特卫普港', 'Belgium', '比利时', 'Antwerp', 'Sea Port', true, 32),
('GBFXT', 'Felixstowe', '费利克斯托港', 'United Kingdom', '英国', 'Felixstowe', 'Sea Port', true, 33),
('GBLGP', 'London Gateway', '伦敦门户港', 'United Kingdom', '英国', 'London', 'Sea Port', true, 34),

-- 东南亚主要港口
('SGSIN', 'Singapore', '新加坡港', 'Singapore', '新加坡', 'Singapore', 'Sea Port', true, 40),
('MYPKG', 'Port Klang', '巴生港', 'Malaysia', '马来西亚', 'Port Klang', 'Sea Port', true, 41),
('THBKK', 'Bangkok', '曼谷港', 'Thailand', '泰国', 'Bangkok', 'Sea Port', true, 42),
('VNCLI', 'Haiphong', '海防港', 'Vietnam', '越南', 'Haiphong', 'Sea Port', true, 43),
('VNSGN', 'Ho Chi Minh', '胡志明港', 'Vietnam', '越南', 'Ho Chi Minh', 'Sea Port', true, 44),

-- 日韩主要港口
('JPYOK', 'Yokohama', '横滨港', 'Japan', '日本', 'Yokohama', 'Sea Port', true, 50),
('JPTYO', 'Tokyo', '东京港', 'Japan', '日本', 'Tokyo', 'Sea Port', true, 51),
('KRPUS', 'Busan', '釜山港', 'South Korea', '韩国', 'Busan', 'Sea Port', true, 52),
('KRINC', 'Incheon', '仁川港', 'South Korea', '韩国', 'Incheon', 'Sea Port', true, 53),

-- 中东主要港口
('AEJEA', 'Jebel Ali', '杰贝阿里港', 'United Arab Emirates', '阿联酋', 'Dubai', 'Sea Port', true, 60),
('AEDXB', 'Dubai', '迪拜港', 'United Arab Emirates', '阿联酋', 'Dubai', 'Sea Port', true, 61),

-- 澳大利亚主要港口
('AUSYD', 'Sydney', '悉尼港', 'Australia', '澳大利亚', 'Sydney', 'Sea Port', true, 70),
('AUMEL', 'Melbourne', '墨尔本港', 'Australia', '澳大利亚', 'Melbourne', 'Sea Port', true, 71)
ON CONFLICT (code) DO NOTHING;

-- 添加表注释
COMMENT ON TABLE "public"."ports" IS '全球港口配置表，用于报价单和物流管理';
COMMENT ON COLUMN "public"."ports"."code" IS '港口代码（UN/LOCODE标准）';
COMMENT ON COLUMN "public"."ports"."name" IS '港口英文名称';
COMMENT ON COLUMN "public"."ports"."name_cn" IS '港口中文名称';
COMMENT ON COLUMN "public"."ports"."is_active" IS '是否启用';
COMMENT ON COLUMN "public"."ports"."sort_order" IS '排序顺序';
