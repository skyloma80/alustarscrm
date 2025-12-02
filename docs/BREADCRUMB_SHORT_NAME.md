# 面包屑导航使用客户简称

## 📌 需求描述

**用户需求**：
面包屑导航中的客户名称应该显示简称（short_name）而不是完整名称。

**示例**：
```
修改前: 🏠 > American Import Solutions LLC > Consumer Electronics Export Project > orders

修改后: 🏠 > American Import > Consumer Electronics Export Project > orders
                ↑ 使用简称
```

**使用场景**：
- 客户名称过长（如 "American Import Solutions LLC"）
- 面包屑导航空间有限
- 使用简称更简洁、易读

---

## ✅ 解决方案

修改 `FileBreadcrumb` 组件，从数据库加载客户的 `short_name`，在面包屑中显示简称。

---

## 🔧 实现逻辑

### 1. 加载客户简称映射

```typescript
const [customerShortNames, setCustomerShortNames] = useState<Record<string, string>>({})

useEffect(() => {
  const loadCustomerShortNames = async () => {
    const supabase = createClient()
    
    // 查询所有客户的名称和简称
    const { data: customers } = await supabase
      .from('customers')
      .select('name, short_name')
    
    if (customers) {
      // 创建映射：完整名称 -> 简称
      const mapping: Record<string, string> = {}
      customers.forEach(customer => {
        if (customer.short_name) {
          mapping[customer.name] = customer.short_name
        }
      })
      setCustomerShortNames(mapping)
    }
  }

  loadCustomerShortNames()
}, [path])
```

**说明**：
- 加载所有客户的 `name` 和 `short_name`
- 创建映射表：`{ "American Import Solutions LLC": "American Import" }`
- 缓存到 state，避免重复查询

---

### 2. 获取显示名称

```typescript
const getSegmentDisplayName = (segment: string, index: number) => {
  // 第一个段是客户名，尝试使用简称
  if (index === 0 && customerShortNames[segment]) {
    return customerShortNames[segment]
  }
  return segment
}
```

**逻辑**：
- `index === 0`：只处理第一个路径段（客户名）
- `customerShortNames[segment]`：查找是否有简称
- 如果有简称，返回简称；否则返回原名

---

### 3. 渲染时使用显示名称

```typescript
{segments.map((segment, index) => {
  const displayName = getSegmentDisplayName(segment, index)
  
  return (
    <Button
      onClick={() => onNavigate(segmentPath)}
      title={index === 0 && displayName !== segment ? segment : undefined}
    >
      {displayName}
    </Button>
  )
})}
```

**特性**：
- 显示简称
- 鼠标悬停时通过 `title` 属性显示完整名称
- 只对客户名（第一个段）添加 tooltip

---

## 📊 效果对比

### 修改前

```
路径: American Import Solutions LLC/Consumer Electronics Export Project/orders

面包屑:
🏠 > American Import Solutions LLC > Consumer Electronics Export Project > orders
     ↑ 完整名称，很长
```

### 修改后

```
路径: American Import Solutions LLC/Consumer Electronics Export Project/orders

面包屑:
🏠 > American Import > Consumer Electronics Export Project > orders
     ↑ 简称，简洁
     
鼠标悬停客户名时显示完整名称
```

---

## 🎯 数据流

```
用户选择客户节点
  ↓
path = "American Import Solutions LLC/Consumer Electronics Export Project"
  ↓
FileBreadcrumb 组件接收 path
  ↓
useEffect 触发，查询数据库
  ↓
SELECT name, short_name FROM customers
  ↓
创建映射: { "American Import Solutions LLC": "American Import" }
  ↓
渲染时查找简称
  ↓
显示: 🏠 > American Import > Consumer Electronics Export Project
```

---

## 🔍 详细示例

### 示例 1：客户有简称

```typescript
数据库:
- name: "American Import Solutions LLC"
- short_name: "American Import"

路径: "American Import Solutions LLC/Project A/rfqs"

面包屑显示:
🏠 > American Import > Project A > rfqs
     ↑ 使用简称

悬停显示:
title="American Import Solutions LLC"
```

### 示例 2：客户无简称

```typescript
数据库:
- name: "Huawei Technologies"
- short_name: null

路径: "Huawei Technologies/5G Project/products"

面包屑显示:
🏠 > Huawei Technologies > 5G Project > products
     ↑ 使用完整名称（因为无简称）

无 tooltip（简称和完整名称相同）
```

### 示例 3：多级路径

```typescript
路径: "American Import Solutions LLC/Project A/rfqs"

segments = [
  "American Import Solutions LLC",  // index=0, 客户名，使用简称
  "Project A",                      // index=1, 项目名，保持原样
  "rfqs"                            // index=2, 文件夹名，保持原样
]

显示:
🏠 > American Import > Project A > rfqs
     ↑ 简称         ↑ 原样      ↑ 原样
```

---

## 🧪 测试场景

### 测试 1：有简称的客户

```
客户: American Import Solutions LLC (简称: American Import)

操作:
1. 选择该客户
2. 查看面包屑

预期:
✅ 显示: 🏠 > American Import
✅ 悬停显示完整名称
```

### 测试 2：无简称的客户

```
客户: TechCorp (简称: null)

操作:
1. 选择该客户
2. 查看面包屑

预期:
✅ 显示: 🏠 > TechCorp
✅ 无 tooltip
```

### 测试 3：深层路径

```
路径: American Import Solutions LLC/Project A/rfqs/subfolder

操作:
1. 导航到深层路径
2. 查看面包屑

预期:
✅ 客户名使用简称
✅ 其他路径段保持原样
✅ 所有段都可点击导航
```

### 测试 4：路径切换

```
操作:
1. 选择客户 A (有简称)
2. 面包屑显示简称
3. 选择客户 B (无简称)
4. 面包屑显示完整名称

预期:
✅ 动态更新显示
✅ 简称加载正确
```

---

## 💡 优化细节

### 1. **性能优化**

```typescript
// 只在路径变化时重新加载
useEffect(() => {
  loadCustomerShortNames()
}, [path])  // 依赖 path

// 缓存映射，避免每次渲染都查询
const [customerShortNames, setCustomerShortNames] = useState<Record<string, string>>({})
```

### 2. **用户体验**

```typescript
// 悬停显示完整名称
title={index === 0 && displayName !== segment ? segment : undefined}
```

**好处**：
- 简称节省空间
- 完整名称通过 tooltip 查看
- 不丢失信息

### 3. **降级处理**

```typescript
// 如果没有简称，使用原名
if (index === 0 && customerShortNames[segment]) {
  return customerShortNames[segment]
}
return segment  // 降级：使用原名
```

### 4. **只处理客户名**

```typescript
if (index === 0 && customerShortNames[segment]) {
  // 只有第一个段（客户名）才查找简称
}
```

**原因**：
- 项目名、文件夹名没有简称概念
- 避免误匹配

---

## 🔄 与其他组件协同

### FileTreeNav（树形导航）

```typescript
// file-tree-nav.tsx
{
  name: customer.short_name || customer.name,  // 显示简称
  path: customer.name  // 路径使用完整名称
}
```

**一致性**：
- 树形导航：显示简称
- 面包屑导航：显示简称 ✅
- 文件路径：使用完整名称（内部）

---

## ⚠️ 注意事项

### 1. **路径匹配**

```typescript
// ❌ 错误：路径中不要使用简称
path = "American Import/Project A"  // 错误

// ✅ 正确：路径中使用完整名称
path = "American Import Solutions LLC/Project A"  // 正确

// 简称只用于显示
displayName = "American Import"  // 仅显示
```

### 2. **数据一致性**

确保 `customers` 表的 `short_name` 字段：
- ✅ 允许 NULL（客户可以没有简称）
- ✅ 不重复（如果作为唯一标识）
- ✅ 简短有意义（一般 2-4 个单词）

### 3. **初始加载**

```typescript
// 第一次渲染时，简称可能还未加载
// 会先显示完整名称，然后更新为简称

// 如果需要避免闪烁，可以添加 loading 状态
const [loading, setLoading] = useState(true)
```

### 4. **空路径**

```typescript
if (segments.length === 0) return  // 根目录，无需查询
```

---

## 🚀 后续优化建议

### 1. **缓存优化**

```typescript
// 全局缓存，避免每次都查询
const customerNamesCache = new Map<string, string>()

// 或使用 React Query
const { data: customerShortNames } = useQuery('customerShortNames', fetchCustomers)
```

### 2. **预加载**

```typescript
// 在应用启动时预加载所有客户简称
// 存储在 Context 或全局 store
```

### 3. **支持多语言**

```typescript
// short_name_en, short_name_cn
const displayName = locale === 'zh' 
  ? customer.short_name_cn 
  : customer.short_name_en
```

### 4. **缩写算法**

如果客户没有手动设置简称，自动生成：
```typescript
function generateShortName(name: string): string {
  // "American Import Solutions LLC" -> "AIS"
  // 取每个单词首字母
  return name.split(' ')
    .filter(w => !['LLC', 'Inc', 'Ltd'].includes(w))
    .map(w => w[0])
    .join('')
}
```

---

## 📋 相关文件

- **修改文件**: `components/files/file-breadcrumb.tsx`
- **数据库表**: `customers` (字段: `name`, `short_name`)
- **相关组件**: 
  - `components/files/file-tree-nav.tsx` (也使用简称)
  - `app/files/_components/files-content-new.tsx` (使用面包屑)

---

## ✅ 数据库要求

确保 `customers` 表有 `short_name` 字段：

```sql
-- 查看表结构
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'customers';

-- 应该包含
-- short_name | text | YES
```

如果没有，需要添加：
```sql
ALTER TABLE customers 
ADD COLUMN short_name TEXT;
```

---

**修复时间**: 2024-12-02  
**版本**: v4.3.0  
**状态**: ✅ 已优化
