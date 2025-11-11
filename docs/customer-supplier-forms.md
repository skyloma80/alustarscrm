# Customers 和 Suppliers 新建表单说明

## 概述

已为 Customers 和 Suppliers 模块创建完整的新建表单页面。

## 页面路径

- **Customers 新建页面**: `/customers/new`
- **Suppliers 新建页面**: `/suppliers/new`

## Customers 新建表单

### 访问入口

1. Customers 列表页点击 "Create New customer" 按钮
2. 直接访问 `/customers/new`

### 表单结构

#### 1. Basic Information（基本信息）
- **Company Name*** - 公司名称（必填）
- **Company Name (Chinese)** - 中文名称
- **Customer Type** - 客户类型
  - Prospect（潜在客户）
  - Customer（客户）
  - VIP Customer（VIP客户）
  - Inactive（未激活）
- **Industry** - 行业
- **Lead Source** - 来源
  - Website, Referral, Exhibition, Cold Call, Social Media, Other
- **Rating** - 评级（0-5星）

#### 2. Contact Information（联系信息）
- **Country*** - 国家（必填）
- **City** - 城市
- **Address** - 地址
- **Email** - 邮箱
- **Phone** - 电话
- **Website** - 网站
- **Primary Contact** - 主要联系人

#### 3. Business Details（业务详情）
- **Payment Terms** - 付款条件
  - T/T, L/C, D/P, D/A, Net 30/60/90
- **Currency** - 货币
  - USD, CNY, EUR, GBP, JPY
- **Credit Limit** - 信用额度
- **Tax ID** - 税号
- **Notes** - 备注

### 自动生成字段

- `customer_number` - 客户编号（CUS + 时间戳）
- `owner_id` - 负责人（当前登录用户）
- `created_by` - 创建人（当前登录用户）
- `created_at` - 创建时间
- `updated_at` - 更新时间

### 提交后操作

创建成功后自动跳转到客户详情页 `/customers/{id}`

## Suppliers 新建表单

### 访问入口

1. Suppliers 列表页点击 "Add New Supplier" 按钮
2. 直接访问 `/suppliers/new`

### 表单结构

#### 1. Basic Information（基本信息）
- **Company Name*** - 公司名称（必填）
- **Company Name (Chinese)** - 中文名称
- **Supplier Type** - 供应商类型
  - Manufacturer（制造商）
  - Wholesaler（批发商）
  - Trading Company（贸易公司）
  - Agent（代理商）
  - Service Provider（服务商）
- **Rating** - 评级（0-5星）

#### 2. Contact Information（联系信息）
- **Country*** - 国家（必填）
- **City** - 城市
- **Address** - 地址
- **Email** - 邮箱
- **Phone** - 电话
- **Website** - 网站
- **Primary Contact** - 主要联系人

#### 3. Business Details（业务详情）
- **Payment Terms** - 付款条件
  - T/T, L/C, D/P, D/A, Net 30/60/90
- **Currency** - 货币
  - CNY, USD, EUR, GBP, JPY
- **Tax ID** - 税号/营业执照号
- **Notes** - 备注

### 自动生成字段

- `supplier_number` - 供应商编号（SUP + 时间戳）
- `is_active` - 默认激活（true）
- `created_at` - 创建时间
- `updated_at` - 更新时间

### 提交后操作

创建成功后自动跳转到供应商详情页 `/suppliers/{id}`

## 技术实现

### 组件结构

```tsx
- MainLayout - 主布局
  - 返回按钮
  - 页面标题和描述
  - 表单区域
    - Card 1: Basic Information
    - Card 2: Contact Information
    - Card 3: Business Details
  - 操作按钮（Cancel / Create）
```

### 状态管理

使用 `useState` 管理表单数据：
```typescript
const [formData, setFormData] = useState({
  name: "",
  country: "",
  // ... 其他字段
})
```

### 表单验证

- **前端验证**: 必填字段检查
- **必填字段**: 
  - Customers: `name`, `country`
  - Suppliers: `name`, `country`

### 数据提交

```typescript
const { data, error } = await supabase
  .from("customers") // 或 "suppliers"
  .insert([formData])
  .select()
  .single()
```

### 错误处理

- 使用 `useToast` 显示错误和成功消息
- `console.error` 记录详细错误信息
- 防止重复提交（`saving` 状态）

## UI/UX 特性

### 1. 响应式设计
- 使用 `grid grid-cols-2` 在大屏幕上并排显示
- 小屏幕自动堆叠

### 2. 表单分组
- 使用 Card 组件分组
- 每组有标题和描述
- 清晰的视觉层次

### 3. 必填字段标识
- 使用红色星号 `*` 标识
- HTML5 `required` 属性

### 4. 交互反馈
- 保存按钮显示加载状态
- 成功/失败 Toast 提示
- 禁用状态防止重复提交

### 5. 导航
- 返回按钮（Back）
- 取消按钮（Cancel）
- 创建成功后自动跳转

## 数据库字段映射

### Customers 表

| 表单字段 | 数据库字段 | 类型 | 必填 | 默认值 |
|---------|-----------|------|------|-------|
| Company Name | name | TEXT | ✅ | - |
| Company Name (CN) | name_cn | TEXT | ❌ | - |
| Customer Type | type | TEXT | ❌ | Prospect |
| Industry | industry | TEXT | ❌ | - |
| Country | country | TEXT | ✅ | - |
| City | city | TEXT | ❌ | - |
| Address | address | TEXT | ❌ | - |
| Email | email | TEXT | ❌ | - |
| Phone | phone | TEXT | ❌ | - |
| Website | website | TEXT | ❌ | - |
| Primary Contact | primary_contact | TEXT | ❌ | - |
| Payment Terms | payment_term | TEXT | ❌ | T/T |
| Currency | currency | TEXT | ❌ | USD |
| Credit Limit | credit_limit | DECIMAL | ❌ | 0 |
| Tax ID | tax_id | TEXT | ❌ | - |
| Rating | rating | INTEGER | ❌ | 0 |
| Lead Source | source | TEXT | ❌ | Other |
| Notes | notes | TEXT | ❌ | - |

### Suppliers 表

| 表单字段 | 数据库字段 | 类型 | 必填 | 默认值 |
|---------|-----------|------|------|-------|
| Company Name | name | TEXT | ✅ | - |
| Company Name (CN) | name_cn | TEXT | ❌ | - |
| Supplier Type | type | TEXT | ❌ | Manufacturer |
| Country | country | TEXT | ✅ | - |
| City | city | TEXT | ❌ | - |
| Address | address | TEXT | ❌ | - |
| Email | email | TEXT | ❌ | - |
| Phone | phone | TEXT | ❌ | - |
| Website | website | TEXT | ❌ | - |
| Primary Contact | primary_contact | TEXT | ❌ | - |
| Payment Terms | payment_term | TEXT | ❌ | T/T |
| Currency | currency | TEXT | ❌ | CNY |
| Tax ID | tax_id | TEXT | ❌ | - |
| Rating | rating | INTEGER | ❌ | 0 |
| Notes | notes | TEXT | ❌ | - |

## 待实现功能

### 1. 客户/供应商编号自动生成优化
当前使用时间戳，建议改为序列号：
```typescript
// 查询最后一个编号
const { data: lastCustomer } = await supabase
  .from('customers')
  .select('customer_number')
  .order('created_at', { ascending: false })
  .limit(1)
  .single()

// 生成新编号 CUS-00001, CUS-00002...
```

### 2. 国家/城市下拉选择
- 使用国家/城市数据库
- 自动补全功能

### 3. 重复检查
- 检查公司名称是否已存在
- 检查邮箱/电话是否重复

### 4. 联系人子表单
- 在新建时同时添加联系人
- 动态添加/删除联系人

### 5. 标签（Tags）功能
- 添加标签输入组件
- 预设标签选择

### 6. 文件上传
- 营业执照上传
- 公司文件附件

### 7. 表单自动保存
- 草稿自动保存
- 防止数据丢失

### 8. 批量导入
- Excel/CSV 导入
- 数据映射和验证

## 相关文档

- [Customers 列表页](../app/customers/page.tsx)
- [Suppliers 列表页](../app/suppliers/page.tsx)
- [数据库架构](../supabase/migrations/001_initial_schema_complete.sql)

## 测试清单

### Customers 新建表单
- [ ] 必填字段验证（name, country）
- [ ] 所有下拉选择正常工作
- [ ] 数字字段接受正确格式
- [ ] 创建成功后跳转到详情页
- [ ] 错误提示正常显示
- [ ] 取消按钮返回列表页
- [ ] 表单响应式布局正常

### Suppliers 新建表单
- [ ] 必填字段验证（name, country）
- [ ] 所有下拉选择正常工作
- [ ] 数字字段接受正确格式
- [ ] 创建成功后跳转到详情页
- [ ] 错误提示正常显示
- [ ] 取消按钮返回列表页
- [ ] 表单响应式布局正常
