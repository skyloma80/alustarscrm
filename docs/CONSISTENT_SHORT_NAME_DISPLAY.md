# 统一使用客户简称显示

## 📌 需求描述

**用户反馈**：
左侧树形导航显示客户简称（如 "AIS"），但右侧的面包屑、上传提示、当前位置等仍显示完整名称（如 "American Import Solutions LLC"），不一致。

**需求**：
全局统一使用客户简称（short_name）显示。

---

## 🎯 涉及的显示位置

### 1. **左侧树形导航** ✅
```tsx
// file-tree-nav.tsx
name: customer.short_name || customer.name
```
**状态**: 已使用简称

---

### 2. **面包屑导航** ✅
```tsx
// file-breadcrumb.tsx
显示: 🏠 > American Import > Project > rfqs
```
**状态**: 已修改为使用简称

---

### 3. **上传区域提示** ✅（本次修复）
```tsx
// files-content-new.tsx
上传到: American Import Solutions LLC
        ↓
上传到: AIS > Consumer Electronics Export Project
```
**状态**: 本次修改为使用简称

---

### 4. **当前位置显示** ✅（本次修复）
```tsx
// files-content-new.tsx
当前位置: American Import Solutions LLC
          ↓
当前位置: AIS > Consumer Electronics Export Project
```
**状态**: 本次修改为使用简称

---

## 🔧 实现方案

### 1. 加载客户简称映射

```typescript
const [customerShortNames, setCustomerShortNames] = useState<Record<string, string>>({})

useEffect(() => {
  const loadCustomerShortNames = async () => {
    const supabase = createClient()
    const { data: customers } = await supabase
      .from('customers')
      .select('name, short_name')
    
    if (customers) {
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
}, [])
```

**说明**：
- 在组件加载时查询所有客户的简称
- 创建映射：`{ "American Import Solutions LLC": "AIS" }`
- 存储在 state 中供全局使用

---

### 2. 路径显示转换函数

```typescript
const getDisplayPath = (path: string): string => {
  if (!path) return path
  
  const segments = path.split('/')
  if (segments.length > 0 && customerShortNames[segments[0]]) {
    segments[0] = customerShortNames[segments[0]]
  }
  
  return segments.join(' > ')
}
```

**功能**：
- 将路径按 `/` 分割为段
- 将第一个段（客户名）替换为简称
- 使用 ` > ` 连接，更美观

**示例**：
```typescript
输入: "American Import Solutions LLC/Consumer Electronics Export Project/rfqs"

处理:
1. 分割: ["American Import Solutions LLC", "Consumer Electronics Export Project", "rfqs"]
2. 替换: ["AIS", "Consumer Electronics Export Project", "rfqs"]
3. 连接: "AIS > Consumer Electronics Export Project > rfqs"

输出: "AIS > Consumer Electronics Export Project > rfqs"
```

---

### 3. 应用到各显示位置

#### 上传提示
```tsx
// 修改前
<p>上传到: {selectedPath || '请先选择位置'}</p>

// 修改后
<p>上传到: {selectedPath ? getDisplayPath(selectedPath) : '请先选择位置'}</p>
```

#### 当前位置
```tsx
// 修改前
<span>当前位置: {selectedPath || '根目录'}</span>

// 修改后
<span>当前位置: {getDisplayPath(selectedPath)}</span>
```

---

## 📊 效果对比

### 修改前（不一致）

```
左侧导航:
  ▼ AIS                          ✅ 简称
    ▼ Consumer Electronics...

面包屑:
  🏠 > American Import Solutions LLC  ❌ 完整名称

上传提示:
  上传到: American Import Solutions LLC  ❌ 完整名称

当前位置:
  当前位置: American Import Solutions LLC  ❌ 完整名称
```

### 修改后（一致）

```
左侧导航:
  ▼ AIS                          ✅ 简称
    ▼ Consumer Electronics...

面包屑:
  🏠 > AIS                        ✅ 简称

上传提示:
  上传到: AIS > Consumer Electronics Export Project  ✅ 简称

当前位置:
  当前位置: AIS > Consumer Electronics Export Project  ✅ 简称
```

---

## 🎨 显示格式优化

### 路径分隔符

使用 ` > ` 而不是 `/`：

```
原格式: American Import/Project A/rfqs
优化后: American Import > Project A > rfqs
```

**优势**：
- ✅ 更清晰的层级关系
- ✅ 避免与文件路径混淆
- ✅ 符合面包屑导航习惯

---

## 🧪 测试场景

### 测试 1：客户有简称

```
数据库:
- name: "American Import Solutions LLC"
- short_name: "AIS"

操作:
1. 选择该客户
2. 检查各显示位置

预期:
✅ 左侧导航: AIS
✅ 面包屑: 🏠 > AIS
✅ 上传到: AIS
✅ 当前位置: AIS
```

### 测试 2：深层路径

```
路径: "American Import Solutions LLC/Project A/rfqs"

预期显示:
✅ 左侧导航: AIS > Project A > rfqs
✅ 面包屑: 🏠 > AIS > Project A > rfqs
✅ 上传到: AIS > Project A > rfqs
✅ 当前位置: AIS > Project A > rfqs
```

### 测试 3：客户无简称

```
数据库:
- name: "TechCorp"
- short_name: null

操作:
1. 选择该客户
2. 检查各显示位置

预期:
✅ 所有位置显示: TechCorp (完整名称)
```

### 测试 4：切换客户

```
操作:
1. 选择客户 A (简称: AIS)
   - 所有位置显示: AIS ✅
2. 选择客户 B (简称: EEG)
   - 所有位置显示: EEG ✅
3. 选择客户 C (无简称)
   - 所有位置显示: TechCorp ✅
```

---

## 💡 设计细节

### 1. **一次加载，多处使用**

```typescript
// ✅ 在 FilesContent 组件中加载一次
useEffect(() => {
  loadCustomerShortNames()
}, [])

// ✅ 在多处使用
- 上传提示: getDisplayPath(selectedPath)
- 当前位置: getDisplayPath(selectedPath)
```

**好处**：
- 避免重复查询
- 性能更好
- 状态统一管理

---

### 2. **降级处理**

```typescript
if (segments.length > 0 && customerShortNames[segments[0]]) {
  segments[0] = customerShortNames[segments[0]]
}
```

**行为**：
- 如果有简称：使用简称
- 如果没有简称：使用完整名称
- 不会导致错误或空显示

---

### 3. **路径格式统一**

所有路径显示都使用 ` > ` 分隔符：

```typescript
return segments.join(' > ')
```

**对比**：
```
内部存储: "AIS/Project A/rfqs"          (使用 /)
显示格式: "AIS > Project A > rfqs"      (使用 >)
```

---

## 🔄 数据流图

```
用户选择节点
  ↓
selectedPath = "American Import Solutions LLC/Project A"
  ↓
getDisplayPath() 调用
  ↓
分割路径: ["American Import Solutions LLC", "Project A"]
  ↓
查找映射: customerShortNames["American Import Solutions LLC"] = "AIS"
  ↓
替换: ["AIS", "Project A"]
  ↓
连接: "AIS > Project A"
  ↓
显示:
- 上传到: AIS > Project A
- 当前位置: AIS > Project A
```

---

## 📋 统一性检查清单

### 显示位置

- [x] **左侧树形导航** - 使用简称
- [x] **面包屑导航** - 使用简称（独立实现）
- [x] **上传区域提示** - 使用简称
- [x] **当前位置显示** - 使用简称
- [ ] **文件路径显示**（如果有） - 需要检查
- [ ] **搜索结果显示**（如果有） - 需要检查

### 显示格式

- [x] 使用 ` > ` 作为分隔符
- [x] 客户名使用简称
- [x] 项目名保持原样
- [x] 文件夹名保持原样

---

## ⚠️ 注意事项

### 1. **内部路径 vs 显示路径**

```typescript
// ❌ 错误：不要修改内部路径
selectedPath = "AIS/Project A"  // 错误

// ✅ 正确：只修改显示
内部: "American Import Solutions LLC/Project A"  // 完整名称
显示: "AIS > Project A"                         // 简称
```

### 2. **面包屑独立实现**

`FileBreadcrumb` 组件有自己的简称加载逻辑，与 `FilesContent` 独立：

```tsx
// FileBreadcrumb - 独立加载
useEffect(() => {
  loadCustomerShortNames()  // 组件内部
}, [path])

// FilesContent - 独立加载
useEffect(() => {
  loadCustomerShortNames()  // 组件内部
}, [])
```

**原因**：
- 组件解耦
- 各自管理状态
- 避免 props 传递

**优化方向**（可选）：
- 使用 Context 全局共享
- 使用 React Query 缓存

### 3. **性能考虑**

当前实现：每个组件独立查询
```
FileBreadcrumb: 1 次查询
FilesContent:   1 次查询
总计:          2 次查询
```

**优化方案**（如果需要）：
```typescript
// 使用 Context
const CustomerContext = createContext()

// 在顶层加载一次
const { customerShortNames } = useCustomerNames()

// 所有子组件共享
总计: 1 次查询
```

---

## 🚀 后续优化建议

### 1. **全局 Context**

```typescript
// contexts/customer-names-context.tsx
export const CustomerNamesProvider = ({ children }) => {
  const [shortNames, setShortNames] = useState({})
  
  useEffect(() => {
    loadCustomerShortNames()
  }, [])
  
  return (
    <CustomerNamesContext.Provider value={shortNames}>
      {children}
    </CustomerNamesContext.Provider>
  )
}

// 使用
const shortNames = useCustomerNames()
```

### 2. **React Query 缓存**

```typescript
const { data: customerShortNames } = useQuery(
  'customerShortNames',
  fetchCustomerShortNames,
  {
    staleTime: 5 * 60 * 1000, // 5分钟
    cacheTime: 10 * 60 * 1000, // 10分钟
  }
)
```

### 3. **显示格式配置**

```typescript
const PATH_DISPLAY_CONFIG = {
  separator: ' > ',        // 可配置
  useShortName: true,      // 可开关
  maxSegments: 5,          // 最多显示段数
}
```

---

## 📋 相关文件

- **修改文件**: 
  - `app/files/_components/files-content-new.tsx`
  - `components/files/file-breadcrumb.tsx` (已修改)
  - `components/files/file-tree-nav.tsx` (已使用简称)

- **涉及数据库表**: 
  - `customers` (字段: `name`, `short_name`)

---

## ✅ 完成状态

| 位置 | 状态 | 备注 |
|------|------|------|
| 左侧树形导航 | ✅ 完成 | 已使用简称 |
| 面包屑导航 | ✅ 完成 | 独立实现 |
| 上传区域提示 | ✅ 完成 | 本次修复 |
| 当前位置显示 | ✅ 完成 | 本次修复 |
| 格式统一 | ✅ 完成 | 使用 ` > ` 分隔 |

---

**修复时间**: 2024-12-02  
**版本**: v4.4.0  
**状态**: ✅ 已统一
