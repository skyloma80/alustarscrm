# 表单优化功能说明

## 已实现功能

### 1. ✅ 编号生成优化 - 序列号

**功能**: 使用日期 + 序列号格式替代时间戳

**格式**:
- **Customers**: `CUS-YYYYMMDD-0001`
- **Suppliers**: `SUP-YYYYMMDD-0001`

**实现**:
- 文件: `lib/utils/number-generator.ts`
- 函数: `generateCustomerNumber()`, `generateSupplierNumber()`

**示例**:
```
CUS-20251111-0001
CUS-20251111-0002
SUP-20251111-0001
SUP-20251111-0002
```

**特点**:
- 每天从 0001 开始
- 自动查询当天最后一个编号
- 4位序列号（支持每天9999条记录）
- 可扩展到其他实体（项目、订单等）

### 2. ✅ 标签输入组件

**功能**: 交互式标签添加/删除

**组件**: `components/ui/tag-input.tsx`

**使用方式**:
```tsx
<TagInput
  value={formData.tags}
  onChange={(tags) => handleChange("tags", tags)}
  placeholder="Add tags (press Enter)..."
  maxTags={10}
/>
```

**特性**:
- ⌨️ 按 Enter 添加标签
- ⌫ 按 Backspace 删除最后一个标签
- 🔘 点击 X 按钮删除指定标签
- 🚫 自动去重
- 📊 可限制最大标签数量
- 🎨 使用 Badge 组件显示

**应用场景**:
- 客户分类: VIP, Retail, Wholesale, Online
- 供应商标记: Trusted, Verified, New
- 产品标签: Hot, Sale, Featured

### 3. ✅ 国家选择组件（带搜索）

**功能**: 下拉选择 + 搜索过滤

**组件**: `components/ui/country-select.tsx`

**使用方式**:
```tsx
<CountrySelect
  value={formData.country}
  onChange={(value) => handleChange("country", value)}
/>
```

**特性**:
- 🔍 实时搜索过滤
- 🌐 包含40+常用国家
- 🇨🇳 支持中英文显示
- ✓ 选中状态标识
- 📱 响应式设计

**国家列表**:
```
China (中国)
United States (美国)
United Kingdom (英国)
Germany (德国)
Japan (日本)
... 40+ countries
```

### 4. ✅ 重复检查

**功能**: 实时检测重复记录

**文件**: `lib/utils/duplicate-check.ts`

**检查字段**:
- **Customers**: 公司名称、邮箱
- **Suppliers**: 公司名称、邮箱

**触发时机**:
- `onBlur` 事件（失去焦点时）
- 自动检查
- 显示警告信息

**用户交互**:
```
⚠️ Warning
• A customer named "ABC Company" already exists
• Email "contact@abc.com" is already used by "ABC Company"

[Continue Anyway] [Cancel]
```

**特性**:
- 🔍 异步检查（不阻塞UI）
- ⚡ 显示检查中状态
- ⚠️ 醒目的警告提示
- ✅ 允许用户确认后继续
- 🔄 输入改变后清除警告

## 集成状态

### Customers 表单 (/customers/new)
- ✅ 编号生成优化
- ✅ 标签输入
- ✅ 国家选择
- ✅ 重复检查（名称 + 邮箱）

### Suppliers 表单 (/suppliers/new)
- ⏳ 待集成（代码已准备好）

## 使用示例

### 完整流程

1. **打开新建页面**
   ```
   /customers/new
   ```

2. **填写公司名称**
   - 输入: "ABC Company"
   - 失去焦点: 自动检查重复
   - 如有重复: 显示警告

3. **选择国家**
   - 点击下拉框
   - 搜索: "china"
   - 选择: "China (中国)"

4. **填写邮箱**
   - 输入: "contact@abc.com"
   - 失去焦点: 检查邮箱重复

5. **添加标签**
   - 输入: "VIP" + Enter
   - 输入: "Wholesale" + Enter
   - 输入: "Online" + Enter

6. **提交表单**
   - 自动生成编号: `CUS-20251111-0001`
   - 保存所有数据
   - 跳转到详情页

## 技术实现

### 编号生成

```typescript
// 生成客户编号
const customerNumber = await generateCustomerNumber()
// 结果: CUS-20251111-0001

// 生成供应商编号
const supplierNumber = await generateSupplierNumber()
// 结果: SUP-20251111-0001
```

### 重复检查

```typescript
// 检查客户重复
const duplicates = await checkCustomerDuplicate(
  formData.name,
  formData.email
)

// 处理结果
duplicates.forEach((dup) => {
  if (dup.isDuplicate) {
    warnings.push(`${dup.field} already exists`)
  }
})
```

### 标签处理

```typescript
// 标签存储为字符串数组
const formData = {
  tags: ["VIP", "Wholesale", "Online"]
}

// 保存到数据库
// PostgreSQL 支持 TEXT[] 类型
```

## 数据库兼容性

### tags 字段

PostgreSQL TEXT[] 类型已支持：
```sql
tags TEXT[] DEFAULT '{}'
```

存储示例：
```sql
INSERT INTO customers (name, tags) 
VALUES ('ABC Company', ARRAY['VIP', 'Wholesale']);
```

查询示例：
```sql
-- 查询包含特定标签的记录
SELECT * FROM customers WHERE 'VIP' = ANY(tags);

-- 查询包含任一标签的记录
SELECT * FROM customers WHERE tags && ARRAY['VIP', 'Retail'];
```

## 待实现功能

### 5. ⏳ 联系人子表单

**目标**: 在创建客户/供应商时同时添加联系人

**设计**:
```tsx
<Card>
  <CardTitle>Contacts</CardTitle>
  <CardContent>
    {contacts.map((contact, index) => (
      <div key={index}>
        <Input placeholder="Name" />
        <Input placeholder="Email" />
        <Input placeholder="Phone" />
        <Button onClick={() => removeContact(index)}>Remove</Button>
      </div>
    ))}
    <Button onClick={addContact}>Add Contact</Button>
  </CardContent>
</Card>
```

**数据结构**:
```typescript
const [contacts, setContacts] = useState([
  {
    name: "",
    position: "",
    email: "",
    phone: "",
    is_primary: false
  }
])
```

### 6. ⏳ 文件上传

**目标**: 上传营业执照、合同等文件

**技术栈**:
- Supabase Storage
- 文件类型: PDF, JPG, PNG
- 最大大小: 10MB

**组件设计**:
```tsx
<FileUpload
  accept=".pdf,.jpg,.png"
  maxSize={10 * 1024 * 1024}
  onUpload={(url) => handleChange("business_license", url)}
/>
```

**存储路径**:
```
customers/{customer_id}/documents/business_license.pdf
suppliers/{supplier_id}/documents/certificate.pdf
```

### 7. ⏳ 自动保存草稿

**目标**: 防止数据丢失

**实现方案**:
```typescript
// 使用 localStorage 存储草稿
useEffect(() => {
  const draft = localStorage.getItem('customer_draft')
  if (draft) {
    setFormData(JSON.parse(draft))
  }
}, [])

// 自动保存
useEffect(() => {
  const timer = setTimeout(() => {
    localStorage.setItem('customer_draft', JSON.stringify(formData))
  }, 2000) // 2秒后保存

  return () => clearTimeout(timer)
}, [formData])
```

**UI提示**:
```tsx
<div className="text-xs text-muted-foreground">
  {isSaving ? "Saving draft..." : "Draft saved"}
</div>
```

### 8. ⏳ 城市自动补全

**目标**: 根据国家提供城市列表

**数据源**:
```typescript
const cities = {
  "China": ["Beijing", "Shanghai", "Guangzhou", "Shenzhen", ...],
  "United States": ["New York", "Los Angeles", "Chicago", ...],
  ...
}
```

**组件**:
```tsx
<CitySelect
  country={formData.country}
  value={formData.city}
  onChange={(value) => handleChange("city", value)}
/>
```

## 性能优化

### 1. 防抖重复检查

```typescript
import { useDebounce } from "@/hooks/use-debounce"

const debouncedName = useDebounce(formData.name, 500)

useEffect(() => {
  if (debouncedName) {
    checkDuplicate(debouncedName)
  }
}, [debouncedName])
```

### 2. 缓存国家列表

```typescript
// 使用静态数据，无需每次请求
const countries = [...] // 静态列表
```

### 3. 懒加载组件

```typescript
const TagInput = lazy(() => import("@/components/ui/tag-input"))
const CountrySelect = lazy(() => import("@/components/ui/country-select"))
```

## 测试清单

### 编号生成
- [ ] 每天第一个编号是 0001
- [ ] 序列号递增正常
- [ ] 跨天后重置为 0001
- [ ] 并发创建不会重复

### 标签输入
- [ ] Enter 键添加标签
- [ ] Backspace 删除标签
- [ ] 点击 X 删除标签
- [ ] 自动去重
- [ ] 达到最大数量时禁止添加

### 国家选择
- [ ] 下拉显示所有国家
- [ ] 搜索过滤正常
- [ ] 选中状态正确显示
- [ ] 移动端显示正常

### 重复检查
- [ ] 失去焦点时触发检查
- [ ] 显示检查中状态
- [ ] 警告信息清晰
- [ ] 允许用户确认继续
- [ ] 输入改变后清除警告

## 相关文件

### 工具函数
- `lib/utils/number-generator.ts` - 编号生成
- `lib/utils/duplicate-check.ts` - 重复检查

### UI 组件
- `components/ui/tag-input.tsx` - 标签输入
- `components/ui/country-select.tsx` - 国家选择

### 页面
- `app/customers/new/page.tsx` - 客户新建（已集成）
- `app/suppliers/new/page.tsx` - 供应商新建（待集成）

## 下一步计划

1. **Suppliers 表单集成** - 应用相同优化
2. **联系人子表单** - 动态添加/删除
3. **文件上传** - Supabase Storage
4. **自动保存** - localStorage + 定时器
5. **城市选择** - 基于国家的级联选择

## 更新日志

**2025-11-11**
- ✅ 实现编号生成优化
- ✅ 创建标签输入组件
- ✅ 创建国家选择组件
- ✅ 实现重复检查功能
- ✅ 集成到 Customers 表单
