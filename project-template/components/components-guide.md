# 组件开发指南

## 概述

本指南提供了两个核心页面模板的使用说明：
- **列表页面模板** (`list-page-template.tsx`): 用于展示数据列表
- **表单页面模板** (`form-page-template.tsx`): 用于数据录入和编辑

---

## 列表页面模板

### 功能特性

#### 核心功能
- ✅ 数据列表展示（表格形式）
- ✅ 搜索功能
- ✅ 多维度筛选（状态、分类等）
- ✅ 分页功能
- ✅ 批量选择
- ✅ 批量操作（删除、导出）
- ✅ 单项操作（编辑、删除）
- ✅ 数据加载状态
- ✅ 错误处理

#### UI组件
- Table (表格)
- Checkbox (复选框)
- Select (下拉选择)
- Input (搜索框)
- Button (操作按钮)
- DropdownMenu (操作菜单)
- AlertDialog (确认对话框)

### 使用步骤

#### 1. 复制模板文件

```bash
cp project-template/components/list-page-template.tsx app/customers/page.tsx
```

#### 2. 修改数据类型

```typescript
// 定义你的数据类型
interface Customer {
  id: string
  name: string
  email: string
  phone: string
  company: string
  status: 'active' | 'inactive'
  created_at: string
}
```

#### 3. 修改API端点

```typescript
// 在 fetchData 函数中
const response = await fetch(`/api/customers?${params}`)
```

#### 4. 自定义表格列

```typescript
<TableHeader>
  <TableRow>
    <TableHead className="w-12">
      <Checkbox ... />
    </TableHead>
    <TableHead>客户名称</TableHead>
    <TableHead>公司</TableHead>
    <TableHead>邮箱</TableHead>
    <TableHead>电话</TableHead>
    <TableHead>状态</TableHead>
    <TableHead>创建时间</TableHead>
    <TableHead className="text-right">操作</TableHead>
  </TableRow>
</TableHeader>

<TableBody>
  {data.map((customer) => (
    <TableRow key={customer.id}>
      <TableCell>
        <Checkbox ... />
      </TableCell>
      <TableCell className="font-medium">{customer.name}</TableCell>
      <TableCell>{customer.company}</TableCell>
      <TableCell>{customer.email}</TableCell>
      <TableCell>{customer.phone}</TableCell>
      <TableCell>{getStatusBadge(customer.status)}</TableCell>
      <TableCell>{formatDate(customer.created_at)}</TableCell>
      <TableCell className="text-right">
        {/* 操作按钮 */}
      </TableCell>
    </TableRow>
  ))}
</TableBody>
```

#### 5. 自定义筛选条件

```typescript
// 添加更多筛选器
const [companyFilter, setCompanyFilter] = useState<string>('all')

// 在UI中添加
<Select value={companyFilter} onValueChange={handleCompanyFilter}>
  <SelectTrigger className="w-[180px]">
    <SelectValue placeholder="公司筛选" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="all">全部公司</SelectItem>
    <SelectItem value="company1">公司1</SelectItem>
    <SelectItem value="company2">公司2</SelectItem>
  </SelectContent>
</Select>
```

### API要求

#### GET端点响应格式

```typescript
{
  "data": [
    {
      "id": "uuid",
      "name": "客户名称",
      "email": "email@example.com",
      // ... 其他字段
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

#### DELETE端点

```typescript
DELETE /api/customers/{id}

// 成功响应
{ "success": true }

// 错误响应
{ "error": "删除失败原因" }
```

---

## 表单页面模板

### 功能特性

#### 核心功能
- ✅ 表单验证（使用Zod）
- ✅ 新增模式
- ✅ 编辑模式
- ✅ 数据加载
- ✅ 数据提交
- ✅ 保存并继续（新增模式）
- ✅ 错误处理
- ✅ 加载状态

#### 表单组件
- Input (文本输入)
- Textarea (多行文本)
- Select (下拉选择)
- Checkbox (复选框)
- Number Input (数字输入)
- Date Input (日期选择)

### 使用步骤

#### 1. 复制模板文件

**新增页面：**
```bash
cp project-template/components/form-page-template.tsx app/customers/new/page.tsx
```

**编辑页面：**
```bash
cp project-template/components/form-page-template.tsx app/customers/[id]/edit/page.tsx
```

#### 2. 定义验证Schema

```typescript
import { z } from 'zod'

const customerSchema = z.object({
  name: z.string()
    .min(2, '名称至少2个字符')
    .max(50, '名称最多50个字符'),
  
  company: z.string()
    .min(1, '请输入公司名称'),
  
  email: z.string()
    .email('请输入有效的邮箱地址'),
  
  phone: z.string()
    .regex(/^1[3-9]\d{9}$/, '请输入有效的手机号'),
  
  address: z.string()
    .max(200, '地址最多200个字符')
    .optional(),
  
  isVip: z.boolean()
    .default(false),
})

type CustomerFormValues = z.infer<typeof customerSchema>
```

#### 3. 设置默认值

```typescript
const form = useForm<CustomerFormValues>({
  resolver: zodResolver(customerSchema),
  defaultValues: {
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    isVip: false,
  },
})
```

#### 4. 自定义表单字段

```typescript
<div className="bg-white rounded-lg shadow p-6 space-y-6">
  <h2 className="text-xl font-semibold mb-4">客户信息</h2>

  {/* 客户名称 */}
  <FormField
    control={form.control}
    name="name"
    render={({ field }) => (
      <FormItem>
        <FormLabel>客户名称 *</FormLabel>
        <FormControl>
          <Input placeholder="请输入客户名称" {...field} />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />

  {/* 公司和邮箱（两列布局） */}
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    <FormField
      control={form.control}
      name="company"
      render={({ field }) => (
        <FormItem>
          <FormLabel>公司 *</FormLabel>
          <FormControl>
            <Input placeholder="请输入公司名称" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />

    <FormField
      control={form.control}
      name="email"
      render={({ field }) => (
        <FormItem>
          <FormLabel>邮箱 *</FormLabel>
          <FormControl>
            <Input type="email" placeholder="example@email.com" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  </div>

  {/* 更多字段... */}
</div>
```

#### 5. 修改API端点

```typescript
// 新增
const response = await fetch('/api/customers', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(submitData),
})

// 编辑
const response = await fetch(`/api/customers/${id}`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(submitData),
})
```

### API要求

#### POST端点（新增）

```typescript
POST /api/customers

// 请求体
{
  "name": "客户名称",
  "company": "公司名称",
  "email": "email@example.com",
  // ... 其他字段
}

// 成功响应
{
  "id": "uuid",
  "name": "客户名称",
  // ... 完整数据
}

// 错误响应
{
  "error": "错误描述"
}
```

#### PUT端点（编辑）

```typescript
PUT /api/customers/{id}

// 请求体（同POST）
// 响应（同POST）
```

#### GET端点（获取单条）

```typescript
GET /api/customers/{id}

// 成功响应
{
  "id": "uuid",
  "name": "客户名称",
  // ... 完整数据
}
```

---

## 常用自定义场景

### 1. 添加文件上传

```typescript
import { useState } from 'react'

const [file, setFile] = useState<File | null>(null)

// 文件选择
<Input 
  type="file"
  onChange={(e) => setFile(e.target.files?.[0] || null)}
  accept=".pdf,.doc,.docx"
/>

// 提交时上传
const formData = new FormData()
formData.append('file', file)
formData.append('data', JSON.stringify(submitData))

const response = await fetch('/api/upload', {
  method: 'POST',
  body: formData,
})
```

### 2. 添加富文本编辑器

```bash
npm install @tiptap/react @tiptap/starter-kit
```

```typescript
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

const editor = useEditor({
  extensions: [StarterKit],
  content: '<p>Hello World!</p>',
})

<EditorContent editor={editor} />
```

### 3. 添加图片预览

```typescript
const [previewUrl, setPreviewUrl] = useState<string>('')

const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0]
  if (file) {
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
  }
}

<Input type="file" accept="image/*" onChange={handleImageChange} />
{previewUrl && (
  <img src={previewUrl} alt="预览" className="w-32 h-32 object-cover" />
)}
```

### 4. 动态表单字段

```typescript
import { useFieldArray } from 'react-hook-form'

const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: "contacts"
})

<div>
  {fields.map((field, index) => (
    <div key={field.id} className="flex gap-2">
      <Input {...form.register(`contacts.${index}.name`)} />
      <Input {...form.register(`contacts.${index}.phone`)} />
      <Button onClick={() => remove(index)}>删除</Button>
    </div>
  ))}
  <Button onClick={() => append({ name: '', phone: '' })}>
    添加联系人
  </Button>
</div>
```

### 5. 级联选择

```typescript
const [provinces, setProvinces] = useState([])
const [cities, setCities] = useState([])

const handleProvinceChange = async (provinceId: string) => {
  // 加载对应城市
  const response = await fetch(`/api/cities?province=${provinceId}`)
  const data = await response.json()
  setCities(data)
}

<Select onValueChange={handleProvinceChange}>
  {/* 省份选项 */}
</Select>

<Select>
  {cities.map(city => (
    <SelectItem key={city.id} value={city.id}>
      {city.name}
    </SelectItem>
  ))}
</Select>
```

---

## 样式自定义

### 修改表单布局

**单列布局：**
```typescript
<div className="space-y-6">
  <FormField ... />
  <FormField ... />
</div>
```

**两列布局：**
```typescript
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
  <FormField ... />
  <FormField ... />
</div>
```

**三列布局：**
```typescript
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  <FormField ... />
  <FormField ... />
  <FormField ... />
</div>
```

**响应式布局：**
```typescript
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {/* 手机1列，平板2列，桌面3列 */}
</div>
```

### 修改表单卡片样式

```typescript
// 默认样式
<div className="bg-white rounded-lg shadow p-6 space-y-6">

// 无阴影
<div className="bg-white rounded-lg border p-6 space-y-6">

// 深色主题
<div className="bg-gray-800 text-white rounded-lg shadow p-6 space-y-6">
```

---

## 性能优化

### 1. 列表分页

```typescript
// 使用虚拟滚动处理大量数据
import { useVirtualizer } from '@tanstack/react-virtual'

const rowVirtualizer = useVirtualizer({
  count: data.length,
  getScrollElement: () => parentRef.current,
  estimateSize: () => 50,
})
```

### 2. 防抖搜索

```typescript
import { useDebounce } from '@/hooks/use-debounce'

const [searchInput, setSearchInput] = useState('')
const debouncedSearch = useDebounce(searchInput, 500)

useEffect(() => {
  handleSearch(debouncedSearch)
}, [debouncedSearch])
```

### 3. 表单性能

```typescript
// 使用 React.memo 避免不必要的重渲染
const FormField = React.memo(function FormField({ ... }) {
  // ...
})

// 使用 useCallback 缓存回调函数
const handleChange = useCallback((value: string) => {
  // 处理逻辑
}, [/* 依赖 */])
```

---

## 测试建议

### 单元测试

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import FormPageTemplate from './form-page-template'

describe('FormPageTemplate', () => {
  it('should validate required fields', async () => {
    render(<FormPageTemplate mode="create" />)
    
    const submitButton = screen.getByRole('button', { name: /创建/i })
    fireEvent.click(submitButton)
    
    expect(await screen.findByText(/名称至少2个字符/i)).toBeInTheDocument()
  })
})
```

### E2E测试

```typescript
import { test, expect } from '@playwright/test'

test('create customer', async ({ page }) => {
  await page.goto('/customers/new')
  
  await page.fill('[name="name"]', '测试客户')
  await page.fill('[name="email"]', 'test@example.com')
  await page.click('button[type="submit"]')
  
  await expect(page).toHaveURL('/customers')
  await expect(page.locator('text=测试客户')).toBeVisible()
})
```

---

## 常见问题

### Q: 如何处理表单的动态验证？
A: 使用`form.trigger()`手动触发验证：
```typescript
const handleCustomValidation = async () => {
  const isValid = await form.trigger('fieldName')
  if (isValid) {
    // 执行操作
  }
}
```

### Q: 如何重置表单？
A: 使用`form.reset()`：
```typescript
form.reset() // 重置到默认值
form.reset(newValues) // 重置到新值
```

### Q: 如何监听表单字段变化？
A: 使用`form.watch()`：
```typescript
const watchedValue = form.watch('fieldName')
useEffect(() => {
  console.log('值变化:', watchedValue)
}, [watchedValue])
```

### Q: 如何处理复杂的嵌套数据？
A: 使用点号表示法：
```typescript
<Input {...form.register('address.street')} />
<Input {...form.register('address.city')} />
```

---

## 参考资源

- [React Hook Form文档](https://react-hook-form.com/)
- [Zod文档](https://zod.dev/)
- [shadcn/ui文档](https://ui.shadcn.com/)
- [TailwindCSS文档](https://tailwindcss.com/)
