# Primary Contact 设计重构

## 📋 问题发现

### 当前设计冲突

```sql
-- suppliers 表
primary_contact TEXT  -- 存储联系人名字（冗余）

-- supplier_contacts 表
is_primary BOOLEAN    -- 标记是否为主要联系人
```

**问题**：
- ❌ 数据冗余：联系人信息既在 `primary_contact` 又在 `supplier_contacts`
- ❌ 数据不一致：两处数据可能不同步
- ❌ 设计混乱：应该用外键引用，而不是存储文本

### ✅ 正确的设计

**选项A：只使用 contacts 表（推荐）**
```sql
-- 移除 primary_contact 字段
-- 使用 supplier_contacts.is_primary 标记主要联系人
```

**优势**：
- ✅ 无数据冗余
- ✅ 数据一致性强
- ✅ 灵活：可添加多个联系人
- ✅ 简单：只需一个 Boolean 字段

**选项B：使用外键引用**
```sql
primary_contact_id TEXT REFERENCES supplier_contacts(id)
```

**劣势**：
- ⚠️ 需要先创建联系人，再更新外键
- ⚠️ 循环依赖问题
- ⚠️ 更复杂的事务处理

## 🎯 实施方案（选项A）

### 1. 数据库迁移

**文件**: `supabase/migrations/011_fix_primary_contact_design.sql`

#### 主要变更

```sql
-- 1. 移除冗余字段
ALTER TABLE customers DROP COLUMN primary_contact;
ALTER TABLE suppliers DROP COLUMN primary_contact;

-- 2. 确保每个实体只有一个主要联系人
CREATE UNIQUE INDEX customer_contacts_unique_primary 
ON customer_contacts (customer_id) 
WHERE is_primary = true;

CREATE UNIQUE INDEX supplier_contacts_unique_primary 
ON supplier_contacts (supplier_id) 
WHERE is_primary = true;

-- 3. 创建视图方便查询
CREATE VIEW customers_with_primary_contact AS
SELECT 
    c.*,
    cc.name as primary_contact_name,
    cc.email as primary_contact_email,
    cc.phone as primary_contact_phone
FROM customers c
LEFT JOIN customer_contacts cc 
    ON c.id = cc.customer_id AND cc.is_primary = true;
```

### 2. 联系人子表单组件

**文件**: `components/forms/contact-form.tsx`

#### 功能特性

- ✅ 动态添加/删除联系人
- ✅ 必填字段验证（姓名、邮箱）
- ✅ 主要联系人标记（Checkbox）
- ✅ 确保只有一个主要联系人
- ✅ 第一个联系人默认为主要
- ✅ 视觉标识（主要联系人高亮）

#### 数据结构

```typescript
interface Contact {
  id?: string
  name: string           // 必填
  email: string          // 必填
  position: string
  department: string
  phone: string
  mobile: string
  wechat: string
  whatsapp: string
  is_primary: boolean    // 主要联系人标记
  notes: string
}
```

### 3. 表单集成

#### Suppliers 新建表单

```tsx
import { ContactForm, Contact } from "@/components/forms/contact-form"

export default function NewSupplierPage() {
  const [formData, setFormData] = useState({
    name: "",
    country: "",
    // ... 其他字段
  })
  
  const [contacts, setContacts] = useState<Contact[]>([])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // 验证：至少需要一个联系人
    if (contacts.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one contact",
        variant: "destructive",
      })
      return
    }

    // 验证：必须有一个主要联系人
    const hasPrimary = contacts.some(c => c.is_primary)
    if (!hasPrimary) {
      toast({
        title: "Validation Error",
        description: "Please set one contact as primary",
        variant: "destructive",
      })
      return
    }

    try {
      // 1. 创建供应商
      const { data: supplier, error: supplierError } = await supabase
        .from("suppliers")
        .insert([formData])
        .select()
        .single()

      if (supplierError) throw supplierError

      // 2. 创建联系人
      const contactsData = contacts.map(contact => ({
        ...contact,
        supplier_id: supplier.id,
      }))

      const { error: contactsError } = await supabase
        .from("supplier_contacts")
        .insert(contactsData)

      if (contactsError) throw contactsError

      toast({
        title: "Success",
        description: "Supplier and contacts created successfully",
      })

      router.push(`/suppliers/${supplier.id}`)
    } catch (error) {
      console.error("Error:", error)
      toast({
        title: "Error",
        description: "Failed to create supplier",
        variant: "destructive",
      })
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* 供应商基本信息 */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent>
          {/* 现有字段 */}
        </CardContent>
      </Card>

      {/* 联系人表单 */}
      <ContactForm
        contacts={contacts}
        onChange={setContacts}
        entityType="supplier"
      />

      <Button type="submit">Create Supplier</Button>
    </form>
  )
}
```

## 📊 新旧对比

### 旧设计

```tsx
// ❌ 旧的方式
<Input
  label="Primary Contact"
  value={formData.primary_contact}
  onChange={(e) => handleChange("primary_contact", e.target.value)}
/>
// 问题：只能存一个名字，没有邮箱、电话等信息
```

### 新设计

```tsx
// ✅ 新的方式
<ContactForm
  contacts={contacts}
  onChange={setContacts}
/>
// 优势：完整的联系人信息，支持多个联系人
```

## 🎨 用户界面

### 联系人列表显示

```
┌─────────────────────────────────────────────┐
│ Contacts                    [+ Add Contact] │
├─────────────────────────────────────────────┤
│                                              │
│ ┌─────────────────────────────────────┐     │
│ │ Contact 1              [Primary] [×]│     │
│ ├─────────────────────────────────────┤     │
│ │ Name:       John Smith              │     │
│ │ Position:   Sales Manager           │     │
│ │ Email:      john@abc.com            │     │
│ │ Phone:      +1 234 567 8900         │     │
│ │ Mobile:     +1 234 567 8901         │     │
│ │ WeChat:     johnsmith123            │     │
│ │                                     │     │
│ │ ☑ Set as primary contact            │     │
│ └─────────────────────────────────────┘     │
│                                              │
│ ┌─────────────────────────────────────┐     │
│ │ Contact 2                        [×]│     │
│ ├─────────────────────────────────────┤     │
│ │ Name:       Mary Johnson            │     │
│ │ Position:   Technical Support       │     │
│ │ Email:      mary@abc.com            │     │
│ │ ...                                 │     │
│ │ ☐ Set as primary contact            │     │
│ └─────────────────────────────────────┘     │
└─────────────────────────────────────────────┘
```

### 视觉特性

- 🟦 主要联系人卡片有蓝色边框
- 🏷️ 显示 "Primary" 标签
- ➕ "Add Contact" 按钮在右上角
- 🗑️ 每个联系人卡片有删除按钮
- ☑️ Checkbox 控制主要联系人

## 🔄 数据流程

### 创建流程

```
1. 用户填写供应商基本信息
   ↓
2. 用户点击 "Add Contact" 添加联系人
   ↓
3. 填写联系人信息（姓名、邮箱、电话等）
   ↓
4. 勾选 "Set as primary contact"
   ↓
5. 可以继续添加更多联系人
   ↓
6. 提交表单
   ↓
7. 先创建 supplier 记录
   ↓
8. 然后创建 supplier_contacts 记录
   ↓
9. 完成（跳转到详情页）
```

### 查询流程

```sql
-- 方式1: 直接查询
SELECT * FROM suppliers WHERE id = 'xxx';
SELECT * FROM supplier_contacts 
WHERE supplier_id = 'xxx' AND is_primary = true;

-- 方式2: 使用视图（推荐）
SELECT * FROM suppliers_with_primary_contact WHERE id = 'xxx';
-- 返回：供应商信息 + 主要联系人信息
```

## 🎯 实施步骤

### Phase 1: 数据库迁移 ✅
- [x] 创建迁移文件 `011_fix_primary_contact_design.sql`
- [x] 移除 `primary_contact` 字段
- [x] 添加唯一索引
- [x] 创建视图

### Phase 2: 组件开发 ✅
- [x] 创建 `ContactForm` 组件
- [x] 实现添加/删除联系人
- [x] 实现主要联系人切换
- [x] 添加验证逻辑

### Phase 3: 表单集成 ✅
- [x] 更新 `app/suppliers/new/page.tsx`
- [x] 更新 `app/customers/new/page.tsx`
- [x] 移除旧的 `primary_contact` Input
- [x] 集成 `ContactForm` 组件
- [x] 更新提交逻辑
- [x] 添加联系人验证（至少一个，必须有主要联系人）
- [x] 集成所有优化功能（TagInput, CountrySelect, RatingInput, 重复检查）

### Phase 4: 列表页更新（待实现）
- [ ] 更新 `app/suppliers/page.tsx`
- [ ] 使用视图查询
- [ ] 显示主要联系人信息

### Phase 5: 详情页更新（待实现）
- [ ] 更新 `app/suppliers/[id]/page.tsx`
- [ ] 显示所有联系人
- [ ] 高亮主要联系人

## 📁 相关文件

### 新建文件
- ✅ `supabase/migrations/011_fix_primary_contact_design.sql`
- ✅ `components/forms/contact-form.tsx`
- ✅ `docs/primary-contact-redesign.md`

### 需要更新的文件
- ⏳ `app/suppliers/new/page.tsx`
- ⏳ `app/customers/new/page.tsx`
- ⏳ `app/suppliers/page.tsx`
- ⏳ `app/customers/page.tsx`
- ⏳ `app/suppliers/[id]/page.tsx`
- ⏳ `app/customers/[id]/page.tsx`

## 🧪 测试清单

### 功能测试
- [ ] 添加第一个联系人时自动设为主要
- [ ] 切换主要联系人时只有一个被标记
- [ ] 删除主要联系人时自动设置下一个
- [ ] 删除最后一个联系人的提示
- [ ] 表单验证（姓名、邮箱必填）
- [ ] 数据保存正确

### UI 测试
- [ ] 主要联系人高亮显示
- [ ] 添加/删除动画流畅
- [ ] 响应式布局正常
- [ ] 移动端显示正常

### 数据库测试
- [ ] 唯一索引生效（一个实体只有一个主要联系人）
- [ ] 视图查询正确
- [ ] 级联删除正常

## 💡 最佳实践

### 1. 验证规则

```typescript
// 至少一个联系人
if (contacts.length === 0) {
  throw new Error("At least one contact is required")
}

// 必须有主要联系人
const hasPrimary = contacts.some(c => c.is_primary)
if (!hasPrimary) {
  throw new Error("One contact must be set as primary")
}

// 姓名和邮箱必填
contacts.forEach((contact, index) => {
  if (!contact.name || !contact.email) {
    throw new Error(`Contact ${index + 1}: Name and email are required`)
  }
})
```

### 2. 用户体验

```typescript
// 第一个联系人自动设为主要
const addContact = () => {
  const newContact = {
    ...emptyContact,
    is_primary: contacts.length === 0  // 自动设置
  }
  setContacts([...contacts, newContact])
}

// 删除主要联系人时的处理
const removeContact = (index: number) => {
  const newContacts = contacts.filter((_, i) => i !== index)
  if (contacts[index].is_primary && newContacts.length > 0) {
    newContacts[0].is_primary = true  // 自动设置下一个
  }
  setContacts(newContacts)
}
```

### 3. 性能优化

```typescript
// 使用视图避免多次查询
const { data } = await supabase
  .from("suppliers_with_primary_contact")  // 使用视图
  .select("*")
  .eq("id", supplierId)
  .single()

// 批量插入联系人
const { error } = await supabase
  .from("supplier_contacts")
  .insert(contacts)  // 一次性插入所有联系人
```

## 🔄 迁移策略

### 对于现有数据

```sql
-- 如果有现有数据需要迁移
-- 1. 将 primary_contact 文本迁移到 supplier_contacts 表
INSERT INTO supplier_contacts (supplier_id, name, is_primary)
SELECT id, primary_contact, true
FROM suppliers
WHERE primary_contact IS NOT NULL AND primary_contact != '';

-- 2. 然后删除 primary_contact 字段
ALTER TABLE suppliers DROP COLUMN primary_contact;
```

## 📚 参考文档

- [Boolean 字段处理指南](./boolean-fields-guide.md)
- [表单优化功能](./form-enhancements.md)
- [客户供应商表单说明](./customer-supplier-forms.md)

## 总结

这次重构解决了：
- ✅ 数据冗余问题
- ✅ 数据一致性问题
- ✅ 设计规范问题
- ✅ 用户体验提升
- ✅ 代码可维护性提升

建议尽快实施这个重构，因为它会影响到整个系统的数据结构。
