# Boolean 字段处理指南

## 字段类型对比

### ❌ 常见混淆

| 字段名 | 实际类型 | 应该用 | 错误用法 |
|--------|---------|--------|---------|
| `primary_contact` | TEXT | Input ✅ | Checkbox ❌ |
| `is_primary` | BOOLEAN | Checkbox ✅ | Input ❌ |
| `is_active` | BOOLEAN | Checkbox ✅ | Input ❌ |
| `email_notifications` | BOOLEAN | Switch ✅ | Input ❌ |

## 数据库字段说明

### TEXT 字段（使用 Input）

```sql
-- customers 表
primary_contact TEXT  -- 主要联系人的名字

-- 存储示例
primary_contact = "John Smith"
primary_contact = "李明"
```

**使用**:
```tsx
<Input
  value={formData.primary_contact}
  onChange={(e) => handleChange("primary_contact", e.target.value)}
  placeholder="Contact person name"
/>
```

### BOOLEAN 字段（使用 Checkbox/Switch）

```sql
-- customer_contacts 表
is_primary BOOLEAN DEFAULT false  -- 是否为主要联系人

-- 存储示例
is_primary = true   -- 是主要联系人
is_primary = false  -- 不是主要联系人
```

**使用**:
```tsx
<Checkbox
  checked={formData.is_primary}
  onCheckedChange={(checked) => handleChange("is_primary", checked)}
/>
```

## 正确的组件选择

### 1. Checkbox（复选框）

**适用场景**: 
- 单个 Boolean 选项
- 多个独立的 Boolean 选项
- 是/否选择

**示例**:
```tsx
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"

// 单个选项
<div className="flex items-center space-x-2">
  <Checkbox
    id="is_primary"
    checked={formData.is_primary}
    onCheckedChange={(checked) => 
      setFormData(prev => ({ ...prev, is_primary: checked }))
    }
  />
  <Label htmlFor="is_primary">Set as primary contact</Label>
</div>

// 多个选项
<div className="space-y-2">
  <div className="flex items-center space-x-2">
    <Checkbox
      id="is_active"
      checked={formData.is_active}
      onCheckedChange={(checked) => handleChange("is_active", checked)}
    />
    <Label htmlFor="is_active">Active</Label>
  </div>
  
  <div className="flex items-center space-x-2">
    <Checkbox
      id="is_verified"
      checked={formData.is_verified}
      onCheckedChange={(checked) => handleChange("is_verified", checked)}
    />
    <Label htmlFor="is_verified">Verified</Label>
  </div>
</div>
```

### 2. Switch（开关）

**适用场景**:
- 设置开关
- 启用/禁用功能
- 更明显的状态切换

**示例**:
```tsx
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

<div className="flex items-center justify-between">
  <div className="space-y-0.5">
    <Label htmlFor="email_notifications">Email Notifications</Label>
    <p className="text-sm text-muted-foreground">
      Receive notifications via email
    </p>
  </div>
  <Switch
    id="email_notifications"
    checked={formData.email_notifications}
    onCheckedChange={(checked) => 
      handleChange("email_notifications", checked)
    }
  />
</div>
```

### 3. Radio Group（单选按钮组）

**适用场景**:
- 多个互斥选项
- 需要可视化所有选项

**示例**:
```tsx
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"

<RadioGroup
  value={formData.status}
  onValueChange={(value) => handleChange("status", value)}
>
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="active" id="active" />
    <Label htmlFor="active">Active</Label>
  </div>
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="inactive" id="inactive" />
    <Label htmlFor="inactive">Inactive</Label>
  </div>
</RadioGroup>
```

## 实际应用示例

### Customers 新建表单

```tsx
export default function NewCustomerPage() {
  const [formData, setFormData] = useState({
    name: "",
    primary_contact: "",  // TEXT - 使用 Input
    is_active: true,      // BOOLEAN - 使用 Checkbox
    email_notifications: true,  // BOOLEAN - 使用 Switch
  })

  return (
    <form>
      {/* TEXT 字段 - 使用 Input */}
      <div className="space-y-2">
        <Label htmlFor="primary_contact">Primary Contact Name</Label>
        <Input
          id="primary_contact"
          value={formData.primary_contact}
          onChange={(e) => 
            setFormData(prev => ({ ...prev, primary_contact: e.target.value }))
          }
          placeholder="John Smith"
        />
      </div>

      {/* BOOLEAN 字段 - 使用 Checkbox */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="is_active"
          checked={formData.is_active}
          onCheckedChange={(checked) => 
            setFormData(prev => ({ ...prev, is_active: checked }))
          }
        />
        <Label htmlFor="is_active">Active customer</Label>
      </div>

      {/* BOOLEAN 字段 - 使用 Switch */}
      <div className="flex items-center justify-between">
        <div>
          <Label htmlFor="email_notifications">Email Notifications</Label>
          <p className="text-sm text-muted-foreground">
            Receive email updates
          </p>
        </div>
        <Switch
          id="email_notifications"
          checked={formData.email_notifications}
          onCheckedChange={(checked) => 
            setFormData(prev => ({ ...prev, email_notifications: checked }))
          }
        />
      </div>
    </form>
  )
}
```

### 联系人子表单（未来实现）

```tsx
interface Contact {
  name: string           // TEXT - Input
  email: string          // TEXT - Input
  is_primary: boolean    // BOOLEAN - Checkbox
}

function ContactForm({ contact, onChange }: ContactFormProps) {
  return (
    <div className="space-y-4 p-4 border rounded">
      <div>
        <Label>Contact Name</Label>
        <Input
          value={contact.name}
          onChange={(e) => onChange({ ...contact, name: e.target.value })}
        />
      </div>

      <div>
        <Label>Email</Label>
        <Input
          type="email"
          value={contact.email}
          onChange={(e) => onChange({ ...contact, email: e.target.value })}
        />
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id={`is_primary_${contact.id}`}
          checked={contact.is_primary}
          onCheckedChange={(checked) => 
            onChange({ ...contact, is_primary: !!checked })
          }
        />
        <Label htmlFor={`is_primary_${contact.id}`}>
          Set as primary contact
        </Label>
      </div>
    </div>
  )
}
```

## Checkbox vs Switch 选择指南

| 特征 | Checkbox | Switch |
|------|----------|--------|
| 外观 | ☑️ 复选框 | 🎚️ 开关滑块 |
| 用途 | 选项勾选 | 设置开关 |
| 视觉强度 | 较弱 | 较强 |
| 适合场景 | 表单选项 | 功能开关 |
| 示例 | "Set as primary" | "Enable notifications" |

### 使用建议

**使用 Checkbox 当**:
- ✅ 表单中的可选项
- ✅ 多个独立的 Boolean 字段
- ✅ 需要紧凑布局
- ✅ 例如：`is_primary`, `is_verified`, `accept_terms`

**使用 Switch 当**:
- ✅ 启用/禁用功能
- ✅ 设置偏好
- ✅ 需要更明显的视觉反馈
- ✅ 例如：`email_notifications`, `is_active`, `auto_sync`

## 数据处理

### TypeScript 类型

```typescript
// 正确的类型定义
interface Customer {
  name: string
  primary_contact: string   // TEXT
  is_active: boolean        // BOOLEAN
}

interface Contact {
  name: string
  email: string
  is_primary: boolean       // BOOLEAN
}
```

### 表单状态

```typescript
// 初始化
const [formData, setFormData] = useState({
  primary_contact: "",      // 空字符串
  is_active: true,          // Boolean 值
  is_verified: false,       // Boolean 值
})

// 更新
const handleChange = (field: string, value: any) => {
  setFormData(prev => ({ ...prev, [field]: value }))
}

// Boolean 字段
handleChange("is_active", true)
handleChange("is_active", false)

// TEXT 字段
handleChange("primary_contact", "John Smith")
```

### 数据库保存

```typescript
// 正确的数据格式
await supabase.from("customers").insert({
  name: "ABC Company",
  primary_contact: "John Smith",  // 字符串
  is_active: true,                // Boolean
})

// 联系人表
await supabase.from("customer_contacts").insert({
  customer_id: "customer-id",
  name: "John Smith",
  email: "john@example.com",
  is_primary: true,               // Boolean
})
```

## 常见错误

### ❌ 错误 1: Boolean 字段使用 Input

```tsx
// 错误
<Input
  type="checkbox"  // 不要这样做
  checked={is_primary}
/>

// 正确
<Checkbox
  checked={is_primary}
  onCheckedChange={(checked) => setIsPrimary(checked)}
/>
```

### ❌ 错误 2: TEXT 字段使用 Checkbox

```tsx
// 错误
<Checkbox
  checked={primary_contact === "John"}  // 不要这样做
/>

// 正确
<Input
  value={primary_contact}
  onChange={(e) => setPrimaryContact(e.target.value)}
/>
```

### ❌ 错误 3: 混淆字段含义

```tsx
// primary_contact 是联系人名字（TEXT），不是 Boolean
const [primary_contact, setPrimaryContact] = useState("")  // ✅

// is_primary 是是否为主要联系人（BOOLEAN）
const [is_primary, setIsPrimary] = useState(false)  // ✅
```

## 最佳实践

### 1. 清晰的标签

```tsx
// 好的标签
<Label>Set as primary contact</Label>
<Label>Enable email notifications</Label>
<Label>Active status</Label>

// 不好的标签
<Label>Primary</Label>  // 含义不明确
<Label>Email</Label>    // 太简单
```

### 2. 提供说明

```tsx
<div className="flex items-center space-x-2">
  <Checkbox
    id="is_primary"
    checked={is_primary}
    onCheckedChange={setIsPrimary}
  />
  <div>
    <Label htmlFor="is_primary">Primary Contact</Label>
    <p className="text-xs text-muted-foreground">
      This contact will be used as the main point of communication
    </p>
  </div>
</div>
```

### 3. 合理的默认值

```tsx
// 合理的默认值
const [formData, setFormData] = useState({
  is_active: true,           // 新客户默认激活
  is_primary: false,         // 不默认设为主要联系人
  email_notifications: true, // 默认开启通知
})
```

## 更新现有表单（TODO）

如果将来实现联系人子表单，应该这样做：

```tsx
// app/customers/new/page.tsx
// 添加联系人子表单

const [contacts, setContacts] = useState<Contact[]>([{
  name: "",
  email: "",
  phone: "",
  is_primary: true,  // 第一个联系人默认为主要联系人
}])

// 渲染联系人表单
{contacts.map((contact, index) => (
  <div key={index}>
    <Input 
      value={contact.name} 
      onChange={...} 
    />
    <Checkbox
      checked={contact.is_primary}
      onCheckedChange={(checked) => {
        // 确保只有一个主要联系人
        const newContacts = contacts.map((c, i) => ({
          ...c,
          is_primary: i === index ? !!checked : false
        }))
        setContacts(newContacts)
      }}
    />
  </div>
))}
```

## 总结

| 字段 | 类型 | 组件 | 用途 |
|------|------|------|------|
| `name` | TEXT | Input | 公司名称 |
| `email` | TEXT | Input | 邮箱地址 |
| `primary_contact` | TEXT | Input | 联系人名字 |
| `is_primary` | BOOLEAN | Checkbox | 是否为主要联系人 |
| `is_active` | BOOLEAN | Checkbox/Switch | 是否激活 |
| `is_verified` | BOOLEAN | Checkbox | 是否已验证 |
| `email_notifications` | BOOLEAN | Switch | 邮件通知开关 |

**记住**: 
- TEXT 字段 → Input
- BOOLEAN 字段 → Checkbox 或 Switch
- 选择选项 → Select 或 RadioGroup
