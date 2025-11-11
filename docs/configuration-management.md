# 配置管理系统文档

## 概述

配置管理系统用于管理外贸业务中的基础数据配置，包括港口、贸易术语、运输方式、付款条件等12个配置表。系统采用统一的管理界面，支持增删改查操作。

## 功能特性

- ✅ 统一的侧边栏导航，快速切换不同配置表
- ✅ 搜索功能，支持多字段模糊搜索
- ✅ 完整的 CRUD 操作（创建、读取、更新、删除）
- ✅ 状态管理（启用/禁用）
- ✅ 排序功能（通过 sort_order 字段）
- ✅ 响应式设计，支持移动端
- ✅ 暗色模式支持
- ✅ Toast 通知反馈

## 访问路径

配置管理页面路径：`/settings`

导航菜单中已经包含 "Settings" 链接。

## 管理的配置表

### 1. Ports（港口信息）
- **表名**: `ports`
- **字段**: code, name, name_cn, country, country_cn, city, type
- **用途**: 管理国际运输港口信息

### 2. Incoterms（贸易术语）
- **表名**: `incoterms`
- **字段**: code, name, name_cn, version
- **用途**: 管理国际贸易术语（如 FOB, CIF 等）

### 3. Shipping Methods（运输方式）
- **表名**: `shipping_methods`
- **字段**: code, name, name_cn, type
- **用途**: 管理货物运输方式

### 4. Payment Terms（付款条件）
- **表名**: `payment_terms`
- **字段**: code, name, name_cn, type, days
- **用途**: 管理付款条件和账期

### 5. Packing Types（包装类型）
- **表名**: `packing_types`
- **字段**: code, name, name_cn
- **用途**: 管理产品包装类型

### 6. Container Types（集装箱类型）
- **表名**: `container_types`
- **字段**: code, name, name_cn, size, capacity
- **用途**: 管理集装箱规格和容量

### 7. Certifications（认证证书）
- **表名**: `certifications`
- **字段**: code, name, name_cn, issuer
- **用途**: 管理产品认证和质量标准

### 8. Trade Types（贸易类型）
- **表名**: `trade_types`
- **字段**: code, name, name_cn
- **用途**: 管理贸易类型和报关分类

### 9. Units of Measurement（计量单位）
- **表名**: `units_of_measurement`
- **字段**: code, name, name_cn, type
- **用途**: 管理产品和货物的计量单位

### 10. Insurance Types（保险类型）
- **表名**: `insurance_types`
- **字段**: code, name, name_cn, coverage
- **用途**: 管理货运保险类型

### 11. Shipping Lines（船公司/承运人）
- **表名**: `shipping_lines`
- **字段**: code, name, name_cn, type, website, contact
- **用途**: 管理航运公司信息

### 12. Customs Documents（报关文件）
- **表名**: `customs_documents`
- **字段**: code, name, name_cn, required
- **用途**: 管理报关所需文件类型

## 技术实现

### 文件结构

```
app/
  settings/
    page.tsx                          # 主页面，包含导航和布局

components/
  settings/
    config-table-template.tsx         # 通用配置表管理模板
    ports-config.tsx                  # 港口配置
    incoterms-config.tsx             # 贸易术语配置
    shipping-methods-config.tsx      # 运输方式配置
    payment-terms-config.tsx         # 付款条件配置
    packing-types-config.tsx         # 包装类型配置
    container-types-config.tsx       # 集装箱类型配置
    certifications-config.tsx        # 认证证书配置
    trade-types-config.tsx           # 贸易类型配置
    units-of-measurement-config.tsx  # 计量单位配置
    insurance-types-config.tsx       # 保险类型配置
    shipping-lines-config.tsx        # 船公司配置
    customs-documents-config.tsx     # 报关文件配置
```

### 核心组件

#### ConfigTableTemplate

通用的配置表管理模板组件，提供：
- 数据加载和显示
- 搜索功能
- 创建/编辑对话框
- 删除确认
- Toast 通知

**Props:**
```typescript
interface ConfigTableProps {
  title: string                 // 页面标题
  description: string           // 页面描述
  tableName: string            // Supabase 表名
  fields: ConfigField[]        // 表单字段配置
  searchFields?: string[]      // 搜索字段（默认：["name", "code"]）
}

interface ConfigField {
  key: string                  // 字段名
  label: string                // 字段标签
  type: "text" | "number" | "boolean" | "textarea"  // 字段类型
  required?: boolean           // 是否必填
  placeholder?: string         // 占位符文本
}
```

### 使用示例

创建新的配置管理组件：

```tsx
"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true },
  { key: "name", label: "Name (EN)", type: "text", required: true },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true },
]

export function MyConfig() {
  return (
    <ConfigTableTemplate
      title="My Configuration"
      description="Manage my configuration items."
      tableName="my_table"
      fields={fields}
      searchFields={["code", "name", "name_cn"]}
    />
  )
}
```

## 数据库要求

所有配置表必须包含以下标准字段：
- `id`: TEXT PRIMARY KEY
- `is_active`: BOOLEAN DEFAULT true
- `sort_order`: INTEGER DEFAULT 0
- `created_at`: TIMESTAMPTZ DEFAULT NOW()
- `updated_at`: TIMESTAMPTZ DEFAULT NOW()

## UI/UX 设计

### 布局结构
- 左侧：固定宽度侧边栏导航（MD屏及以上）
- 右侧：主内容区域，显示当前选中的配置表
- 移动端：侧边栏改为顶部堆叠布局

### 样式规范
遵循项目全局 UI 规范：
- 背景：`bg-background` (#f8fafc)
- 卡片：`bg-card` (白色)
- 边框：`border-border` (#e2e8f0)
- 圆角：`rounded-xl`
- 阴影：`shadow-sm`

### 交互反馈
- 创建/更新/删除操作后显示 Toast 通知
- 删除前需要用户确认
- 表单验证错误时显示提示

## 权限控制

当前版本未实现权限控制，所有登录用户都可以访问和修改配置。

**后续优化建议：**
- 添加 RLS（Row Level Security）策略
- 区分管理员和普通用户权限
- 添加操作日志记录

## 使用流程

### 1. 添加新配置项
1. 点击侧边栏选择要管理的配置表
2. 点击右上角 "Add New" 按钮
3. 填写表单字段（带 * 的为必填项）
4. 点击 "Create" 按钮保存

### 2. 编辑配置项
1. 在表格中找到要编辑的项
2. 点击右侧 "Edit" 图标按钮
3. 修改表单字段
4. 点击 "Update" 按钮保存

### 3. 删除配置项
1. 在表格中找到要删除的项
2. 点击右侧 "Delete" 图标按钮
3. 在确认对话框中点击 "确定"

### 4. 搜索配置项
1. 在搜索框中输入关键词
2. 系统自动进行多字段模糊搜索
3. 实时显示搜索结果

### 5. 启用/禁用配置项
1. 编辑配置项
2. 勾选或取消勾选 "Active" 复选框
3. 保存更改

## 扩展开发

### 添加新的配置表

1. 在数据库中创建新表（包含标准字段）
2. 创建新的配置组件文件
3. 在 `app/settings/page.tsx` 中添加导航项
4. 添加对应的渲染逻辑

示例：
```tsx
// 1. 创建 components/settings/new-config.tsx
export function NewConfig() {
  return (
    <ConfigTableTemplate
      title="New Configuration"
      description="..."
      tableName="new_table"
      fields={[...]}
    />
  )
}

// 2. 在 app/settings/page.tsx 中添加
import { NewConfig } from "@/components/settings/new-config"

const NAV_ITEMS = [
  // ... 其他项
  { id: "new-config", label: "New Config", icon: SomeIcon },
]

// 3. 在 renderContent() 中添加
case "new-config":
  return <NewConfig />
```

## 常见问题

### Q: 创建配置时出现 "row-level security policy" 错误？
A: 这是因为数据库表启用了 RLS 但没有配置策略。请按照以下步骤修复：

1. 运行迁移文件：`supabase/migrations/003_add_config_tables_rls.sql`
2. 或者在 Supabase Dashboard 的 SQL Editor 中执行该文件内容
3. 详细说明请查看：[修复 RLS 策略文档](./fix-rls-policy.md)

### Q: 为什么修改后数据没有立即更新？
A: 检查浏览器控制台是否有错误，确认 Supabase 连接正常。

### Q: 如何自定义字段验证？
A: 在 `ConfigTableTemplate` 组件中修改 `handleSubmit` 函数，添加自定义验证逻辑。

### Q: 如何导出配置数据？
A: 当前版本未实现导出功能，可以通过 Supabase Dashboard 直接导出。

### Q: 如何批量导入配置数据？
A: 当前版本未实现批量导入，可以通过 Supabase Dashboard 或 SQL 脚本导入。

## 待优化功能

- [ ] 批量导入/导出功能
- [ ] 操作日志记录
- [ ] 权限控制
- [ ] 数据版本控制
- [ ] 国际化支持（动态切换语言）
- [ ] 高级搜索和筛选
- [ ] 自定义排序
- [ ] 数据验证规则配置

## 初始数据

系统提供了完整的种子数据，包含 118 条常用配置：

- **执行文件**: `supabase/seed_config_data.sql`
- **详细说明**: [种子数据指南](./seed-data-guide.md)

### 快速导入

在 Supabase Dashboard 的 SQL Editor 中执行：
```bash
# 复制 supabase/seed_config_data.sql 的内容并执行
```

包含的数据：
- 10 个主要港口
- 11 个 Incoterms 2020 术语
- 8 种运输方式
- 10 种付款条件
- 8 种包装类型
- 8 种集装箱规格
- 10 种国际认证
- 8 种贸易类型
- 12 种计量单位
- 9 种保险类型
- 12 家船公司/快递公司
- 12 种报关文件

## 相关文档

- [种子数据指南](./seed-data-guide.md) - 详细的种子数据说明
- [RLS 策略修复](./fix-rls-policy.md) - 修复权限问题
- [HTML to Next.js Conversion Guide](./development/HTML_TO_NEXTJS_CONVERSION_GUIDE.md)
- [Coding Standards](./development/coding-standards.md)
- [数据库架构](../supabase/migrations/002_initial_schema_part2.sql)
