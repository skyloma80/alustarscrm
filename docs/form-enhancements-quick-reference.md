# 表单优化功能快速参考

## 🚀 已实现功能（6/7 + 1 额外）

| 功能 | 状态 | 文件 | 使用 |
|------|------|------|------|
| 📊 编号生成优化 | ✅ | `lib/utils/number-generator.ts` | `CUS-20251111-0001` |
| 🏷️ 标签输入 | ✅ | `components/ui/tag-input.tsx` | 按Enter添加标签 |
| 🌐 国家选择 | ✅ | `components/ui/country-select.tsx` | 搜索+选择 |
| 🔍 重复检查 | ✅ | `lib/utils/duplicate-check.ts` | 失焦自动检测 |
| ⭐ 评分组件 | ✅ | `components/ui/rating-input.tsx` | 点击星星评分 |
| 👥 联系人子表单 | ✅ | `components/forms/contact-form.tsx` | 动态添加联系人 |
| 📎 文件上传 | ⏳ | - | 待实现 |
| 💾 自动保存 | ⏳ | - | 待实现 |

## 快速使用

### 1. 编号生成

```typescript
import { generateCustomerNumber, generateSupplierNumber } from "@/lib/utils/number-generator"

// 生成客户编号
const customerNumber = await generateCustomerNumber()
// 输出: CUS-20251111-0001

// 生成供应商编号
const supplierNumber = await generateSupplierNumber()
// 输出: SUP-20251111-0001
```

### 2. 标签输入

```tsx
import { TagInput } from "@/components/ui/tag-input"

<TagInput
  value={tags}
  onChange={setTags}
  placeholder="Type and press Enter..."
  maxTags={10}
/>

// 操作:
// - 输入文字 + Enter: 添加标签
// - Backspace (空输入时): 删除最后一个
// - 点击 X: 删除指定标签
```

### 3. 国家选择

```tsx
import { CountrySelect } from "@/components/ui/country-select"

<CountrySelect
  value={country}
  onChange={setCountry}
  placeholder="Select country..."
/>

// 特性:
// - 40+ 常用国家
// - 中英文显示
// - 实时搜索
```

### 4. 重复检查

```typescript
import { checkCustomerDuplicate } from "@/lib/utils/duplicate-check"

// 检查重复
const duplicates = await checkCustomerDuplicate(name, email)

duplicates.forEach((dup) => {
  if (dup.isDuplicate) {
    console.log(`${dup.field} already exists: ${dup.existingName}`)
  }
})

// 在表单中使用
<Input
  value={name}
  onChange={(e) => setName(e.target.value)}
  onBlur={() => checkDuplicate()}  // 失焦检查
/>
```

### 5. 评分组件

```tsx
import { RatingInput } from "@/components/ui/rating-input"

// 基础使用
<RatingInput
  value={rating}
  onChange={(rating) => setRating(rating)}
/>

// 显示数值
<RatingInput
  value={rating}
  onChange={(rating) => setRating(rating)}
  showValue  // 显示 "3/5"
/>

// 大尺寸
<RatingInput
  value={rating}
  onChange={(rating) => setRating(rating)}
  size="lg"
/>

// 操作:
// - 点击星星: 设置评分
// - 鼠标悬停: 预览效果
// - 支持 0-5 星评分
```

### 6. 联系人子表单

```tsx
import { ContactForm, Contact } from "@/components/forms/contact-form"

// 状态管理
const [contacts, setContacts] = useState<Contact[]>([])

// 使用组件
<ContactForm
  contacts={contacts}
  onChange={setContacts}
  entityType="customer"  // 或 "supplier"
/>

// 验证
if (contacts.length === 0) {
  // 至少需要一个联系人
}

const hasPrimary = contacts.some(c => c.is_primary)
if (!hasPrimary) {
  // 必须有一个主要联系人
}

// 保存
const contactsData = contacts.map(contact => ({
  customer_id: customerId,
  name: contact.name,
  email: contact.email,
  is_primary: contact.is_primary,
  // ... 其他字段
}))

await supabase.from("customer_contacts").insert(contactsData)

// 特性:
// - 动态添加/删除联系人
// - 主要联系人标记（Checkbox）
// - 自动确保只有一个主要联系人
// - 第一个联系人默认为主要
// - 完整字段：姓名、职位、部门、邮箱、电话、微信、WhatsApp
```

## 完整示例（Customers 表单）

```tsx
"use client"

import { useState } from "react"
import { TagInput } from "@/components/ui/tag-input"
import { CountrySelect } from "@/components/ui/country-select"
import { generateCustomerNumber } from "@/lib/utils/number-generator"
import { checkCustomerDuplicate } from "@/lib/utils/duplicate-check"

export default function NewCustomerPage() {
  const [formData, setFormData] = useState({
    name: "",
    country: "",
    email: "",
    tags: [] as string[],
  })
  const [duplicateWarnings, setDuplicateWarnings] = useState<string[]>([])

  // 检查重复
  const handleBlurCheck = async (field: 'name' | 'email') => {
    const duplicates = await checkCustomerDuplicate(
      formData.name,
      formData.email
    )
    // 处理警告...
  }

  // 提交
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // 生成编号
    const customerNumber = await generateCustomerNumber()
    
    // 保存数据
    await supabase.from('customers').insert({
      ...formData,
      customer_number: customerNumber,
    })
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* 公司名称 + 重复检查 */}
      <Input
        value={formData.name}
        onChange={(e) => setFormData({...formData, name: e.target.value})}
        onBlur={() => handleBlurCheck('name')}
      />

      {/* 国家选择 */}
      <CountrySelect
        value={formData.country}
        onChange={(value) => setFormData({...formData, country: value})}
      />

      {/* 邮箱 + 重复检查 */}
      <Input
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({...formData, email: e.target.value})}
        onBlur={() => handleBlurCheck('email')}
      />

      {/* 标签 */}
      <TagInput
        value={formData.tags}
        onChange={(tags) => setFormData({...formData, tags})}
      />

      <Button type="submit">Create Customer</Button>
    </form>
  )
}
```

## 效果展示

### 编号生成
```
第1个客户: CUS-20251111-0001
第2个客户: CUS-20251111-0002
第3个客户: CUS-20251111-0003
...
次日第1个: CUS-20251112-0001
```

### 标签输入
```
[VIP] [Wholesale] [Online] [Trusted]
输入: "New" → 按Enter → [VIP] [Wholesale] [Online] [Trusted] [New]
```

### 国家选择
```
🔍 Search: "china"
✓ China (中国)  ← 已选中
  Chile (智利)
  Colombia (哥伦比亚)
```

### 重复检查
```
⚠️ Warning
• A customer named "ABC Company" already exists
• Email "contact@abc.com" is already used by "XYZ Corp"

继续？ [Yes] [No]
```

## 文件结构

```
lib/
  utils/
    ├── number-generator.ts      # 编号生成
    └── duplicate-check.ts       # 重复检查

components/
  ui/
    ├── tag-input.tsx            # 标签输入
    └── country-select.tsx       # 国家选择

app/
  customers/
    └── new/
        └── page.tsx             # 已集成所有功能
  suppliers/
    └── new/
        └── page.tsx             # 待集成
```

## 集成状态

### ✅ Customers (/customers/new)
- [x] 编号生成优化
- [x] 标签输入
- [x] 国家选择  
- [x] 重复检查（名称+邮箱）

### ⏳ Suppliers (/suppliers/new)
- [ ] 编号生成优化（代码已准备）
- [ ] 标签输入（代码已准备）
- [ ] 国家选择（代码已准备）
- [ ] 重复检查（代码已准备）

## 下一步

### 应用到 Suppliers
1. 复制 Customers 的import语句
2. 添加相同的状态管理
3. 替换Input为CountrySelect
4. 添加TagInput组件
5. 集成重复检查逻辑

### 新功能开发
1. **联系人子表单**
   - 动态添加/删除联系人
   - 主联系人标识
   
2. **文件上传**
   - Supabase Storage集成
   - 营业执照、证书上传
   
3. **自动保存草稿**
   - localStorage存储
   - 定时自动保存
   - 恢复草稿提示

## 常见问题

### Q: 编号会重复吗？
A: 不会。使用日期+序列号，每天重置。同一秒创建多个也不会重复。

### Q: 标签数量有限制吗？
A: 可以设置 `maxTags` 属性限制。默认无限制。

### Q: 国家列表可以扩展吗？
A: 可以。编辑 `country-select.tsx` 的 `countries` 数组。

### Q: 重复检查会影响性能吗？
A: 不会。使用异步检查，不阻塞UI。可添加防抖优化。

## 详细文档

- 完整文档: `docs/form-enhancements.md`
- 表单说明: `docs/customer-supplier-forms.md`
