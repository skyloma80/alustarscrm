# 服务供应商管理系统

## 📋 概述

本迁移文件创建了完整的服务供应商管理系统，包括5类服务商和统一的询价管理系统。

## 🗂️ 数据库表结构

### 1. 物流服务商 (logistics_providers)
**用途**: 管理提供国内运输、仓储、装卸等服务的物流公司

**核心字段**:
- 基本信息：公司名称、代码、联系方式
- 服务能力：服务类型、服务区域、运输方式
- 车队信息：是否自有车队、车辆类型、特殊车辆
- 仓储信息：是否有仓库、仓库面积、位置
- 评价指标：评分、订单数、准点率

**典型应用场景**:
- 工厂到港口的国内运输
- 仓储服务
- 装柜、拖车服务
- 港口杂费服务

### 2. 质检机构 (inspection_agencies)
**用途**: 管理第三方质检、验货、审厂服务机构

**核心字段**:
- 资质信息：认证证书、许可证号、有效期
- 服务能力：检验类型、行业聚焦、测试能力
- 实验室：是否有实验室、实验室位置、认证
- 评价指标：评分、检验次数、通过率

**典型应用场景**:
- 产前检验 (Pre-Production Inspection)
- 生产中检验 (During Production Inspection)
- 出货前检验 (Pre-Shipment Inspection)
- 装柜监装 (Loading Supervision)
- 工厂审核 (Factory Audit)

### 3. 保险公司 (insurance_companies)
**用途**: 管理提供货物保险、信用保险等服务的保险公司

**核心字段**:
- 资质信息：许可证号、注册资本、偿付能力
- 保险产品：保险类型、承保类型、承保区域
- 承保能力：最大承保金额、最低保费、费率
- 理赔信息：理赔周期、理赔率

**典型应用场景**:
- CIF条款下的货物保险
- 信用保险
- 责任保险

### 4. 报关行 (customs_brokers)
**用途**: 管理提供报关、商检等服务的报关公司

**核心字段**:
- 资质信息：海关代码、许可证、AEO认证等级
- 服务能力：服务港口、服务类型、许可产品
- 专业能力：退税、保税仓、自贸区等
- 系统对接：电子口岸、报关系统

**典型应用场景**:
- 出口报关
- 进口报关
- 商检服务
- 退税申报

### 5. 国际货运代理 (freight_forwarders)
**用途**: 管理提供国际运输、订舱、拖车等服务的货代公司

**核心字段**:
- 资质信息：货代许可证、NVOCC、IATA代码
- 服务能力：运输方式、合作船公司/航空公司、服务航线
- 综合服务：报关、仓储、拖车、保险、拼箱
- 系统对接：货物跟踪系统、API接口

**典型应用场景**:
- 海运整柜/拼箱 (FCL/LCL)
- 空运/快递
- 铁路运输
- 多式联运

### 6. 服务询价记录 (service_inquiry_records)
**用途**: 统一管理所有服务类型的询价记录

**核心字段**:
- 询价编号：自动生成（如 INQ-LOG-202411-00001）
- 多态关联：关联任意类型的服务商
- 询价详情：JSONB存储，根据服务类型不同
- 状态跟踪：草稿、待发、已发、已报价等
- 报价结果：金额、有效期、付款条件、交期

**支持的询价类型**:
- **LOGISTICS**: DOMESTIC_TRANSPORT, WAREHOUSE, PORT_SERVICE, LOADING
- **INSPECTION**: PRE_PRODUCTION, DURING_PRODUCTION, PRE_SHIPMENT, LOADING_SUPERVISION, FACTORY_AUDIT
- **INSURANCE**: CARGO_INSURANCE, CREDIT_INSURANCE
- **CUSTOMS**: EXPORT_DECLARATION, IMPORT_DECLARATION, INSPECTION_CERTIFICATE
- **FREIGHT**: SEA_FCL, SEA_LCL, AIR_FREIGHT, EXPRESS, RAIL

## 🚀 执行步骤

### 1. 执行迁移文件
```bash
# 在Supabase SQL Editor中执行
supabase/migrations/20_service_providers_system.sql
```

### 2. 执行种子数据（可选）
```bash
# 插入示例数据，方便测试
supabase/seeds/10_service_providers_data.sql
```

## 📊 示例数据说明

种子数据包含：
- **3家物流服务商**: 上海顺达、宁波港物流、广州快捷
- **3家质检机构**: SGS、ITS、CCIC
- **3家保险公司**: 人保、太平洋、安盛天平
- **3家报关行**: 上海外港、深圳华运、宁波港报关
- **3家国际货代**: 中国外运、锦程物流、嘉利货代
- **3条询价记录**: 物流询价、质检询价、保险询价

## 🔍 核心功能特性

### 1. 多态关联设计
服务询价记录通过 `provider_type` 和 `provider_id` 实现多态关联：
```sql
-- 查询某物流公司的所有询价
SELECT * FROM service_inquiry_records
WHERE provider_type = 'logistics_providers'
AND provider_id = 'xxx-xxx-xxx';
```

### 2. 统一视图查询
通过 `v_service_providers_summary` 视图可以统一查询所有类型的服务商：
```sql
-- 查询所有优选服务商
SELECT * FROM v_service_providers_summary
WHERE is_preferred = true
ORDER BY rating DESC;
```

### 3. 自动生成询价编号
使用 `generate_inquiry_number()` 函数自动生成编号：
```sql
-- 生成物流询价编号
SELECT generate_inquiry_number('LOGISTICS');
-- 返回: INQ-LOG-202411-00001
```

### 4. JSONB灵活存储
`inquiry_details` 字段使用JSONB存储，支持不同类型的询价内容：
```json
// 物流询价
{
  "pickup_address": "上海市XXX",
  "delivery_address": "上海港",
  "cargo_info": { ... }
}

// 质检询价
{
  "product_category": "ELECTRONICS",
  "inspection_standards": ["IEC", "CE"],
  "inspection_items": [...]
}
```

## 🎯 业务流程示例

### 费用预算询价流程
```
1. 项目经理创建费用预算
   ↓
2. AI分析建议需要询价的费用项
   ↓
3. 选择费用项，点击"询价"按钮
   ↓
4. 系统根据费用类别显示对应的服务商列表
   ↓
5. 选择服务商，填写询价详情
   ↓
6. 发送询价邮件/微信
   ↓
7. 供应商回复报价
   ↓
8. 录入报价，对比选择
   ↓
9. 确认费用，更新费用预算
```

## 📈 索引优化

所有表都创建了完善的索引：
- 状态索引：快速查询活跃/非活跃供应商
- 评分索引：快速排序
- 优选索引：快速查询推荐供应商
- GIN索引：支持数组字段高效查询（如服务类型、服务区域）

## 🔗 与费用预算系统集成

### 关联关系
```
cost_budgets (费用预算)
    ↓
cost_budget_items (费用项)
    ↓
service_inquiry_records (询价记录)
    ↓
logistics_providers / inspection_agencies / ... (服务商)
```

### 典型查询
```sql
-- 查询某费用项的所有询价记录
SELECT sir.*, vps.provider_name, vps.contact_person
FROM service_inquiry_records sir
LEFT JOIN v_service_providers_summary vps 
  ON sir.provider_type = vps.provider_type 
  AND sir.provider_id = vps.id
WHERE sir.cost_item_id = 'xxx-xxx-xxx'
ORDER BY sir.created_at DESC;
```

## ⚠️ 注意事项

1. **多态关联**: `provider_type` 和 `provider_id` 需要同时使用才能正确定位服务商
2. **询价编号**: 每个服务类别有独立的编号序列
3. **JSONB查询**: 使用 `->` 或 `->>` 操作符查询JSONB字段
4. **数组字段**: 使用 `@>` 操作符查询数组包含关系

## 🎨 前端集成建议

### 1. 服务商管理页面
```
/logistics-providers      - 物流服务商列表
/inspection-agencies      - 质检机构列表
/insurance-companies      - 保险公司列表
/customs-brokers          - 报关行列表
/freight-forwarders       - 国际货代列表
```

### 2. 询价功能组件
```typescript
<ServiceInquiryDialog
  serviceCategory="LOGISTICS"
  costItemId={itemId}
  onSuccess={handleInquirySuccess}
/>
```

### 3. 费用预算集成
在费用预算Tab中，根据费用类别显示对应的询价按钮：
```typescript
{item.category === 'DOMESTIC_LOGISTICS' && (
  <LogisticsInquiryButton itemId={item.id} />
)}
{item.category === 'INSPECTION' && (
  <InspectionInquiryButton itemId={item.id} />
)}
```

## 📚 相关文档

- 费用预算系统: `/supabase/migrations/19_cost_budget_system.sql`
- AI Agent配置: `/supabase/seeds/09_cost_budget_ai_agent.sql`
