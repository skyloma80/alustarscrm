# 导航结构说明

## 📋 概述

WedoCRM系统采用**分组下拉菜单**的导航结构，将相关功能模块组织在一起，避免顶部导航栏过于拥挤。

## 🎯 当前导航结构

### 主导航菜单

```
├─ Dashboard (仪表盘)
├─ Projects (项目管理)
├─ Customers (客户管理)
├─ Suppliers (产品供应商)
├─ Service Providers ▼ (服务供应商 - 下拉菜单)
│  ├─ 物流服务商 (Logistics Providers)
│  ├─ 质检机构 (Inspection Agencies)
│  ├─ 保险公司 (Insurance Companies)
│  ├─ 报关行 (Customs Brokers)
│  └─ 国际货代 (Freight Forwarders)
├─ RFQ (询价管理)
├─ Sales Orders (销售订单)
├─ Purchase Orders (采购订单)
├─ AI Agents (AI代理)
└─ Config (系统配置)
```

## 🔍 设计理念

### 为什么要分组？

1. **避免菜单过长**: 5类服务商 + 9个现有菜单 = 14个菜单项过于拥挤
2. **逻辑清晰**: 将相同类型的功能（服务供应商）归为一组
3. **易于扩展**: 未来可以继续添加新的服务商类型而不影响主导航
4. **用户友好**: 符合用户的思维模式（服务供应商是一个整体概念）

### 分组原则

#### 产品供应商 vs 服务供应商

| 类型 | 表名 | 用途 | 导航位置 |
|------|------|------|----------|
| **产品供应商** | `suppliers` | 产品制造商、贸易商 | 独立菜单项 |
| **服务供应商** | 5个独立表 | 提供各类服务的公司 | 下拉菜单分组 |

**为什么分开？**
- 产品供应商是核心业务，使用频率高 → 独立菜单项
- 服务供应商是辅助功能，虽然重要但使用频率相对较低 → 下拉分组

## 💻 技术实现

### 菜单数据结构

```typescript
const menuItems = [
  // 普通菜单项
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: BarChart3,
  },
  
  // 下拉菜单项
  {
    title: "Service Providers",
    icon: Truck,
    hasDropdown: true,  // 标识为下拉菜单
    children: [
      {
        title: "物流服务商",
        href: "/service-providers/logistics",
        icon: Truck,
      },
      // ... 其他子项
    ],
  },
]
```

### 桌面端实现

- 使用 `DropdownMenu` 组件
- 鼠标悬停或点击展开下拉菜单
- 下拉菜单项带图标和文字
- 当前激活的子项会高亮显示

### 移动端实现

- 直接展开显示所有子项（不使用下拉）
- 子项添加左缩进（`pl-8`）区分层级
- 保持一致的交互体验

## 📂 路由规划

### Service Providers 路由结构

```
app/
└── service-providers/
    ├── logistics/              物流服务商
    │   ├── page.tsx           - 列表页
    │   ├── new/
    │   │   └── page.tsx      - 新增页
    │   └── [id]/
    │       ├── page.tsx      - 详情页
    │       └── edit/
    │           └── page.tsx  - 编辑页
    │
    ├── inspection/             质检机构
    │   └── ... (同上结构)
    │
    ├── insurance/              保险公司
    │   └── ... (同上结构)
    │
    ├── customs/                报关行
    │   └── ... (同上结构)
    │
    └── freight/                国际货代
        └── ... (同上结构)
```

### URL 示例

```
/service-providers/logistics              - 物流服务商列表
/service-providers/logistics/new          - 新增物流服务商
/service-providers/logistics/[id]         - 物流服务商详情
/service-providers/logistics/[id]/edit    - 编辑物流服务商

/service-providers/inspection             - 质检机构列表
/service-providers/insurance              - 保险公司列表
/service-providers/customs                - 报关行列表
/service-providers/freight                - 国际货代列表
```

## 🎨 图标选择

每个服务商类型都有独特的图标，方便识别：

| 服务商类型 | 图标 | Lucide Icon |
|-----------|------|-------------|
| 物流服务商 | 🚛 | `Truck` |
| 质检机构 | ✅ | `ClipboardCheck` |
| 保险公司 | 🛡️ | `Shield` |
| 报关行 | ⚓ | `Anchor` |
| 国际货代 | ✈️ | `Plane` |

## 🔄 导航高亮逻辑

### 下拉菜单高亮

当用户访问任何服务商页面时：
- **桌面端**: "Service Providers" 按钮高亮
- **移动端**: 对应的子项高亮
- **下拉菜单**: 当前子项高亮显示

```typescript
// 判断是否有子项被激活
const isActive = item.children.some(
  child => pathname === child.href || pathname.startsWith(child.href + "/")
)
```

## 📱 响应式设计

### 桌面端 (md及以上)
- 水平导航栏
- 下拉菜单展开
- 显示完整的文字和图标

### 移动端 (md以下)
- 侧边抽屉导航
- 子项直接展开显示
- 左缩进表示层级关系

## 🚀 未来扩展

### 可能的新分组

如果未来功能继续增加，可以考虑新增分组：

```
├─ Trading Documents ▼ (贸易文档)
│  ├─ 发票管理
│  ├─ 装箱单管理
│  ├─ 提单管理
│  └─ 报关单管理
│
├─ Financial ▼ (财务管理)
│  ├─ 应收账款
│  ├─ 应付账款
│  ├─ 银行账户
│  └─ 汇率管理
│
└─ Reports ▼ (报表中心)
   ├─ 销售报表
   ├─ 采购报表
   ├─ 库存报表
   └─ 财务报表
```

### 扩展原则

1. **不超过3级**: 主菜单 → 分组 → 子项（最多3级）
2. **每组3-7项**: 下拉菜单子项控制在3-7个为宜
3. **逻辑相关**: 只有逻辑相关的功能才分组
4. **频率考虑**: 高频功能保持独立菜单项

## 📝 修改导航

### 添加新的服务商类型

1. **更新菜单配置** (`components/header.tsx`)
```typescript
children: [
  // ... 现有子项
  {
    title: "新服务商类型",
    href: "/service-providers/new-type",
    icon: NewIcon,
  },
]
```

2. **创建路由页面**
```
app/service-providers/new-type/
├── page.tsx
├── new/page.tsx
└── [id]/
    ├── page.tsx
    └── edit/page.tsx
```

3. **创建数据库表**
```sql
-- supabase/migrations/XX_new_service_type.sql
CREATE TABLE new_service_providers (
  -- 字段定义
);
```

### 添加新的分组

1. **定义分组结构**
```typescript
{
  title: "新分组名称",
  icon: GroupIcon,
  hasDropdown: true,
  children: [
    { title: "子项1", href: "/path1", icon: Icon1 },
    { title: "子项2", href: "/path2", icon: Icon2 },
  ],
}
```

2. **创建对应路由**
3. **更新本文档**

## ✅ 总结

- ✅ 采用分组下拉菜单解决导航拥挤问题
- ✅ 区分产品供应商和服务供应商
- ✅ 桌面端下拉，移动端展开
- ✅ 路由结构清晰，易于维护
- ✅ 图标明确，易于识别
- ✅ 支持未来扩展

## 🔗 相关文件

- `/components/header.tsx` - 导航组件
- `/components/layout/main-layout.tsx` - 布局组件
- `/app/service-providers/*/` - 服务商页面
- `/supabase/migrations/20_service_providers_system.sql` - 数据库表
