# 服务商管理页面快速创建指南

## ✅ 已完成

### 物流服务商 (Logistics) - 100%
- ✅ `/app/service-providers/logistics/page.tsx` - 列表页
- ✅ `/app/service-providers/logistics/new/page.tsx` - 新增页
- ✅ `/app/service-providers/logistics/[id]/page.tsx` - 详情页
- ✅ `/app/service-providers/logistics/[id]/edit/page.tsx` - 编辑页

### 质检机构 (Inspection) - 50%
- ✅ `/app/service-providers/inspection/page.tsx` - 列表页
- ✅ `/app/service-providers/inspection/new/page.tsx` - 新增页
- ⏳ `/app/service-providers/inspection/[id]/page.tsx` - 详情页（需创建）
- ⏳ `/app/service-providers/inspection/[id]/edit/page.tsx` - 编辑页（需创建）

## 📋 待创建页面

### 质检机构 - 剩余页面
复制物流服务商的详情和编辑页面，修改以下内容：

#### 详情页修改要点
```typescript
// 1. 表名
from('logistics_providers') → from('inspection_agencies')

// 2. 路由
/service-providers/logistics → /service-providers/inspection

// 3. 图标和标题
<Truck /> → <ClipboardCheck />
"物流服务商" → "质检机构"

// 4. 字段映射
company_name → agency_name
company_code → agency_code
transport_modes → inspection_types
has_own_fleet → has_lab
vehicle_types → certifications
warehouse_area → lab_locations
on_time_rate → pass_rate

// 5. 统计卡片
准点率 → 通过率
订单数 → 检验数
```

#### 编辑页修改要点
与详情页相同的修改，额外注意表单字段

### 保险公司 (Insurance)
**表名**: `insurance_companies`
**图标**: `<Shield />`
**特殊字段**:
- company_name (公司名称)
- license_number (许可证号)
- insurance_types (保险类型)
- max_coverage_amount (最大承保金额)
- claim_settlement_rate (理赔率)

**4个页面**:
- 列表页
- 新增页
- 详情页
- 编辑页

### 报关行 (Customs)
**表名**: `customs_brokers`
**图标**: `<Anchor />`
**特殊字段**:
- company_name (公司名称)
- customs_code (海关代码)
- aeo_certification (AEO认证)
- service_ports (服务港口)
- has_eport (电子口岸)

**4个页面**:
- 列表页
- 新增页
- 详情页
- 编辑页

### 国际货代 (Freight)
**表名**: `freight_forwarders`
**图标**: `<Plane />`
**特殊字段**:
- company_name (公司名称)
- nvocc_license (NVOCC许可证)
- iata_code (IATA代码)
- shipping_lines (合作船公司)
- airlines (合作航空公司)
- service_routes (服务航线)

**4个页面**:
- 列表页
- 新增页
- 详情页
- 编辑页

## 🚀 快速创建步骤

### 方法1：手动复制修改（推荐用于理解结构）

1. **复制文件**
```bash
# 质检机构详情页
cp logistics/[id]/page.tsx inspection/[id]/page.tsx

# 质检机构编辑页
cp logistics/[id]/edit/page.tsx inspection/[id]/edit/page.tsx
```

2. **批量替换**
使用IDE的全局替换功能：
- `logistics_providers` → `inspection_agencies`
- `/service-providers/logistics` → `/service-providers/inspection`
- `Truck` → `ClipboardCheck`
- `provider` → `agency`
- `物流服务商` → `质检机构`

3. **调整字段**
根据上面的字段映射表修改特殊字段

### 方法2：使用脚本（快速批量）

创建一个复制脚本 `create-service-provider.js`:

```javascript
const fs = require('fs');
const path = require('path');

const config = {
  inspection: {
    table: 'inspection_agencies',
    icon: 'ClipboardCheck',
    title: '质检机构',
    varName: 'agency',
    fields: {
      name: 'agency_name',
      code: 'agency_code',
    }
  },
  insurance: {
    table: 'insurance_companies',
    icon: 'Shield',
    title: '保险公司',
    varName: 'company',
    fields: {
      name: 'company_name',
      code: 'company_code',
    }
  },
  customs: {
    table: 'customs_brokers',
    icon: 'Anchor',
    title: '报关行',
    varName: 'broker',
    fields: {
      name: 'company_name',
      code: 'customs_code',
    }
  },
  freight: {
    table: 'freight_forwarders',
    icon: 'Plane',
    title: '国际货代',
    varName: 'forwarder',
    fields: {
      name: 'company_name',
      code: 'company_code',
    }
  }
};

function createServiceProvider(type) {
  const cfg = config[type];
  const templateDir = 'app/service-providers/logistics';
  const targetDir = `app/service-providers/${type}`;
  
  // 复制并替换内容
  // ... 实现复制逻辑
}
```

### 方法3：使用代码生成工具（最快）

我可以为你生成一个完整的代码生成脚本，自动创建所有页面。

## 📊 进度追踪

| 服务商类型 | 列表 | 新增 | 详情 | 编辑 | 完成度 |
|-----------|------|------|------|------|--------|
| 物流服务商 | ✅ | ✅ | ✅ | ✅ | 100% |
| 质检机构 | ✅ | ✅ | ⏳ | ⏳ | 50% |
| 保险公司 | ⏳ | ⏳ | ⏳ | ⏳ | 0% |
| 报关行 | ⏳ | ⏳ | ⏳ | ⏳ | 0% |
| 国际货代 | ⏳ | ⏳ | ⏳ | ⏳ | 0% |

## 🎯 字段对照表

### 通用字段（所有服务商都有）
- 基本信息: name/agency_name/company_name, code, short_name, address, website
- 联系方式: contact_person, contact_title, email, phone, mobile, wechat_id
- 评价信息: rating, review_count, status, is_preferred
- 其他: tags, notes, created_at, updated_at

### 特殊字段对照

| 物流 | 质检 | 保险 | 报关 | 货代 |
|------|------|------|------|------|
| company_name | agency_name | company_name | company_name | company_name |
| service_types | inspection_types | insurance_types | - | - |
| has_own_fleet | has_lab | - | has_eport | - |
| vehicle_types | certifications | - | - | - |
| warehouse_area | lab_locations | - | - | - |
| on_time_rate | pass_rate | claim_settlement_rate | - | - |
| - | industry_focus | coverage_types | service_ports | service_routes |
| - | license_number | license_number | customs_code | nvocc_license |
| - | - | max_coverage_amount | aeo_certification | iata_code |
| - | - | - | - | shipping_lines |
| - | - | - | - | airlines |

## 💡 最佳实践

1. **先完成一个类型**
   - 建议先完成质检机构的详情和编辑页
   - 测试确保功能正常
   - 然后批量复制到其他类型

2. **使用TypeScript类型定义**
   ```typescript
   // 创建共享的基础类型
   interface BaseServiceProvider {
     id: string
     contact_person: string
     email: string
     phone: string
     status: string
     rating: number
     // ...
   }
   
   interface LogisticsProvider extends BaseServiceProvider {
     company_name: string
     // ...
   }
   ```

3. **组件复用**
   - 抽取通用的状态Badge组件
   - 抽取通用的联系信息展示组件
   - 抽取通用的评价星级组件

## 🔗 相关文件

- 导航配置: `/components/header.tsx`
- 数据库表: `/supabase/migrations/20_service_providers_system.sql`
- 种子数据: `/supabase/seeds/10_service_providers_data.sql`
- 模板参考: `/app/service-providers/logistics/*`
