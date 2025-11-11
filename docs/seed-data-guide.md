# 配置表种子数据说明

## 概述

为所有配置表提供了完整的初始种子数据，包含常用的外贸基础数据。

## 数据统计

| 配置表 | 中文名称 | 数据条数 | 说明 |
|--------|---------|---------|------|
| ports | 港口信息 | 10 | 主要国际港口 |
| incoterms | 贸易术语 | 11 | Incoterms 2020 全部术语 |
| shipping_methods | 运输方式 | 8 | 常见运输方式 |
| payment_terms | 付款条件 | 10 | 常见付款方式 |
| packing_types | 包装类型 | 8 | 常见包装方式 |
| container_types | 集装箱类型 | 8 | 标准集装箱规格 |
| certifications | 认证证书 | 10 | 常见国际认证 |
| trade_types | 贸易类型 | 8 | 中国贸易类型 |
| units_of_measurement | 计量单位 | 12 | 常用计量单位 |
| insurance_types | 保险类型 | 9 | 货运保险类型 |
| shipping_lines | 船公司 | 12 | 主要船公司和快递公司 |
| customs_documents | 报关文件 | 12 | 常见报关文件 |

**总计**: 118 条初始数据

## 使用方法

### 方法 1: 通过 Supabase Dashboard（推荐）

1. 登录 [Supabase Dashboard](https://app.supabase.com)
2. 选择你的项目
3. 进入 **SQL Editor**
4. 复制 `supabase/seed_config_data.sql` 的内容
5. 粘贴到编辑器
6. 点击 **Run** 执行

### 方法 2: 通过 Supabase CLI

```bash
# 在项目根目录执行
npx supabase db execute --file supabase/seed_config_data.sql
```

### 方法 3: 作为迁移文件

如果想将种子数据作为迁移的一部分：

```bash
# 复制到 migrations 目录
cp supabase/seed_config_data.sql supabase/migrations/004_seed_config_data.sql

# 运行迁移
npx supabase migration up
```

## 执行顺序

**重要**: 请按以下顺序执行 SQL 脚本：

1. ✅ `002_initial_schema_part2.sql` - 创建表结构
2. ✅ `003_add_config_tables_rls.sql` 或 `quick-fix-rls.sql` - 添加 RLS 策略
3. ✅ `seed_config_data.sql` - 插入种子数据

## 数据特点

### 1. 防重复插入
使用 `ON CONFLICT (code) DO NOTHING` 确保：
- 可以安全地重复执行
- 不会产生重复数据
- 不会覆盖已有数据

### 2. 固定 ID
所有数据使用固定的 ID（如 `port-001`），便于：
- 在代码中引用
- 建立外键关系
- 数据迁移和同步

### 3. 双语支持
所有数据包含：
- 英文名称（`name`）
- 中文名称（`name_cn`）
- 适合国际化应用

### 4. 排序支持
通过 `sort_order` 字段控制显示顺序

## 数据详情

### 1. Ports（港口信息）
包含中国主要港口和国际重要港口：
- 上海港、宁波港、深圳港、广州港
- 青岛港、天津港、厦门港
- 纽约港、洛杉矶港、新加坡港

### 2. Incoterms（贸易术语）
完整的 Incoterms 2020 术语：
- EXW, FCA, CPT, CIP
- DAP, DPU, DDP
- FAS, FOB, CFR, CIF

### 3. Shipping Methods（运输方式）
- 海运（Sea Freight）
- 空运（Air Freight）
- 铁路运输（Rail Freight）
- 公路运输（Truck Freight）
- 快递（Express Delivery）
- 整柜/拼柜（FCL/LCL）
- 多式联运（Multimodal）

### 4. Payment Terms（付款条件）
- 电汇（TT）
- 信用证（L/C）
- 付款交单（D/P）
- 承兑交单（D/A）
- 赊账（OA）
- 各种账期（Net 30/60/90）

### 5. Container Types（集装箱类型）
标准集装箱规格：
- 20GP（33 CBM）
- 40GP（67 CBM）
- 40HC（76 CBM）
- 45HC（86 CBM）
- 冷藏柜（20RF/40RF）
- 开顶柜（20OT/40OT）

### 6. Certifications（认证证书）
国际主流认证：
- CE（欧盟）
- ISO 9001/14001
- FDA（美国）
- RoHS, FCC, UL
- 3C（中国）
- GS, REACH

### 7. Shipping Lines（船公司）
全球主要船公司：
- Maersk（马士基）
- MSC（地中海航运）
- CMA CGM（达飞）
- COSCO（中远）
- Hapag-Lloyd（赫伯罗特）
- ONE, Evergreen, Yang Ming

国际快递公司：
- DHL, FedEx, UPS, TNT

### 8. Customs Documents（报关文件）
常见报关文件：
- 商业发票（必需）
- 装箱单（必需）
- 提单（必需）
- 原产地证
- 保险单
- 各类检验证书

## 验证数据

执行种子数据后，可以运行以下查询验证：

```sql
-- 查看各表数据量
SELECT 
    'ports' as table_name, COUNT(*) as count FROM ports
UNION ALL
SELECT 'incoterms', COUNT(*) FROM incoterms
UNION ALL
SELECT 'shipping_methods', COUNT(*) FROM shipping_methods
UNION ALL
SELECT 'payment_terms', COUNT(*) FROM payment_terms
UNION ALL
SELECT 'packing_types', COUNT(*) FROM packing_types
UNION ALL
SELECT 'container_types', COUNT(*) FROM container_types
UNION ALL
SELECT 'certifications', COUNT(*) FROM certifications
UNION ALL
SELECT 'trade_types', COUNT(*) FROM trade_types
UNION ALL
SELECT 'units_of_measurement', COUNT(*) FROM units_of_measurement
UNION ALL
SELECT 'insurance_types', COUNT(*) FROM insurance_types
UNION ALL
SELECT 'shipping_lines', COUNT(*) FROM shipping_lines
UNION ALL
SELECT 'customs_documents', COUNT(*) FROM customs_documents;
```

预期结果：
```
table_name              | count
-----------------------|-------
ports                  | 10
incoterms              | 11
shipping_methods       | 8
payment_terms          | 10
packing_types          | 8
container_types        | 8
certifications         | 10
trade_types            | 8
units_of_measurement   | 12
insurance_types        | 9
shipping_lines         | 12
customs_documents      | 12
```

## 自定义数据

### 添加新数据
在配置管理页面 `/settings` 中可以直接添加新数据。

### 修改种子数据
编辑 `seed_config_data.sql` 文件，然后重新执行。

### 清空数据
如果需要清空并重新导入：

```sql
-- 清空所有配置表（谨慎操作！）
TRUNCATE TABLE ports CASCADE;
TRUNCATE TABLE incoterms CASCADE;
TRUNCATE TABLE shipping_methods CASCADE;
TRUNCATE TABLE payment_terms CASCADE;
TRUNCATE TABLE packing_types CASCADE;
TRUNCATE TABLE container_types CASCADE;
TRUNCATE TABLE certifications CASCADE;
TRUNCATE TABLE trade_types CASCADE;
TRUNCATE TABLE units_of_measurement CASCADE;
TRUNCATE TABLE insurance_types CASCADE;
TRUNCATE TABLE shipping_lines CASCADE;
TRUNCATE TABLE customs_documents CASCADE;

-- 然后重新执行 seed_config_data.sql
```

## 注意事项

1. **执行前确保 RLS 策略已配置**
   - 否则会出现权限错误
   - 先执行 `quick-fix-rls.sql`

2. **可以安全地重复执行**
   - 使用了 `ON CONFLICT DO NOTHING`
   - 不会产生重复数据

3. **ID 格式固定**
   - 格式：`{table}-{number}`
   - 例如：`port-001`, `inco-001`
   - 便于代码引用

4. **数据可以修改**
   - 通过配置管理页面修改
   - 或直接在数据库中修改

## 后续扩展

可以根据业务需要添加更多数据：

- 更多港口（如欧洲、非洲港口）
- 更多船公司
- 行业特定的认证
- 公司特定的贸易类型
- 更多计量单位

## 相关文档

- [配置管理系统文档](./configuration-management.md)
- [RLS 策略修复文档](./fix-rls-policy.md)
- [数据库架构](../supabase/migrations/002_initial_schema_part2.sql)
