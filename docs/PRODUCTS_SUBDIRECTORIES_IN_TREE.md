# 文件树导航 - Products 子目录显示

## 📌 需求描述

**用户需求**：
在文件管理的树形导航中，`products` 文件夹下应该显示子目录，每个产品一个目录。

**示例**：
```
▼ AIS
  ▼ Consumer Electronics Export Project
    ▼ products                    ← 应该可以展开
      ▶ Widget Pro               ← 产品目录
      ▶ Smart Device            ← 产品目录
      ▶ USB Cable               ← 产品目录
    ▶ rfqs
    ▶ orders
    ▶ quotations
```

---

## 🔧 实现方案

### 修改文件
`components/files/file-tree-nav.tsx`

### 修改内容

#### 1. 加载所有产品数据

```typescript
// 加载所有项目的产品
const { data: allProducts } = await supabase
  .from('products')
  .select('id, name, project_id')
  .order('name')
```

**说明**：
- 一次性查询所有产品
- 按 `project_id` 分组使用
- 按名称排序

---

#### 2. 为每个项目匹配产品

```typescript
.map((project) => {
  // 获取该项目的所有产品
  const projectProducts = (allProducts || [])
    .filter((product) => product.project_id === project.id)
    .map((product) => ({
      id: `product-${product.id}`,
      name: product.name,
      type: 'folder' as const,
      path: `${customer.name}/${project.name}/products/${product.name}`,
      customerId: customer.id,
      projectId: project.id,
      children: [],  // 产品节点没有子节点
    }))

  return {
    // ... 项目节点配置
    children: [
      {
        id: `folder-${project.id}-products`,
        name: 'products',
        type: 'folder' as const,
        path: `${customer.name}/${project.name}/products`,
        children: projectProducts,  // ← 关键：添加产品子节点
      },
      // ... 其他文件夹
    ]
  }
})
```

---

## 📊 树形结构

### 修改前（平的）
```
TreeNode
├── Customer
│   └── Project
│       ├── products (folder, no children)
│       ├── rfqs (folder, no children)
│       ├── orders (folder, no children)
│       └── quotations (folder, no children)
```

### 修改后（层次化）
```
TreeNode
├── Customer
│   └── Project
│       ├── products (folder)
│       │   ├── Product A (folder)
│       │   ├── Product B (folder)
│       │   └── Product C (folder)
│       ├── rfqs (folder, no children)
│       ├── orders (folder, no children)
│       └── quotations (folder, no children)
```

---

## 🎯 节点配置

### 产品节点
```typescript
{
  id: `product-${product.id}`,      // 唯一 ID
  name: product.name,                // 产品名称
  type: 'folder' as const,           // 类型：文件夹
  path: `${customer.name}/${project.name}/products/${product.name}`,
  customerId: customer.id,           // 关联客户
  projectId: project.id,             // 关联项目
  children: [],                      // 空数组（产品下暂无子节点）
}
```

**说明**：
- `type: 'folder'`：产品节点作为文件夹显示
- `children: []`：产品节点可以展开，但目前没有子节点
- 路径包含产品名称：`...products/Widget Pro`

---

## 🔄 工作流程

```
页面加载
  ↓
调用 loadTree()
  ↓
查询数据库:
  1. SELECT * FROM customers
  2. SELECT * FROM projects
  3. SELECT * FROM products  ← 新增
  ↓
构建树形结构:
  For each customer:
    For each project in customer:
      ├─ 获取 projectProducts (filter by project_id)
      │
      └─ 构建 project node:
         ├─ products folder
         │  ├─ Product A
         │  ├─ Product B
         │  └─ Product C
         ├─ rfqs folder
         ├─ orders folder
         └─ quotations folder
  ↓
setTree(treeData)
  ↓
渲染树形导航
```

---

## 💡 用户体验

### 展开交互

```
用户点击 products 文件夹旁的箭头
  ↓
展开显示所有产品子目录
  ↓
用户点击某个产品节点
  ↓
选中该产品路径
  ↓
文件列表显示该产品的所有文件
```

### 路径示例

```
点击 "Widget Pro" 产品
  ↓
selectedPath = "American Import Solutions LLC/Consumer Electronics Export Project/products/Widget Pro"
  ↓
loadFiles(pathPrefix, nodeType='folder')
  ↓
显示该产品的所有文件:
- spec.pdf
- image1.jpg
- manual.docx
```

---

## 📂 文件路径格式

### 存储路径（使用客户简称）
```
AIS/Consumer_Electronics_Export_Project/products/Widget_Pro/photo/image.jpg
AIS/Consumer_Electronics_Export_Project/products/Widget_Pro/specification/spec.pdf
```

### 树形导航路径（使用完整名称）
```
American Import Solutions LLC/Consumer Electronics Export Project/products/Widget Pro
```

**注意**：
- 树形导航使用完整客户名称（匹配查询）
- 存储路径使用客户简称（节省空间）
- 文件查询时会自动转换

---

## 🧪 测试场景

### 测试 1：展开 products 文件夹

```
操作:
1. 打开文件管理页面
2. 展开客户 > 项目
3. 点击 products 文件夹旁的箭头

预期:
✅ products 文件夹展开
✅ 显示该项目的所有产品
✅ 每个产品可以点击选择
```

### 测试 2：点击产品节点

```
操作:
1. 展开 products
2. 点击 "Widget Pro"

预期:
✅ selectedPath 更新为 ".../products/Widget Pro"
✅ 面包屑显示完整路径
✅ 文件列表显示该产品的文件
✅ 上传区域提示 "上传到: AIS > Project > products > Widget Pro"
```

### 测试 3：产品文件显示

```
前提:
- Widget Pro 产品下有 3 张图片、2 个文档

操作:
1. 点击 Widget Pro 节点

预期:
✅ 文件列表显示 5 个文件
✅ 文件来自:
  - .../products/Widget_Pro/photo/*.jpg
  - .../products/Widget_Pro/specification/*.pdf
```

### 测试 4：无产品的项目

```
前提:
- 项目 A 没有任何产品

操作:
1. 展开项目 A
2. 点击 products 文件夹箭头

预期:
✅ products 文件夹展开
✅ 显示空列表（无产品子节点）
✅ 或显示提示文字
```

---

## ⚠️ 注意事项

### 1. **性能优化**

```typescript
// ✅ 当前实现：一次性加载所有产品
const { data: allProducts } = await supabase
  .from('products')
  .select('id, name, project_id')

// 优点：
- 只查询一次数据库
- 适合产品数量适中（<1000）的场景

// 如果产品数量很大，考虑懒加载：
- 只在展开 products 文件夹时查询
- 按项目 ID 查询该项目的产品
```

### 2. **产品名称变更**

如果产品名称修改：
```
修改前路径: .../products/Old Name
修改后路径: .../products/New Name

影响:
- 树形导航自动更新（重新加载）
- 文件路径需要更新（如果路径包含产品名）
```

**建议**：
- 产品文件路径使用产品 ID 而不是名称
- 或者在产品名称变更时更新所有关联文件的路径

### 3. **type: 'folder'**

```typescript
type: 'folder' as const
```

**为什么使用 'folder'？**
- 保持与其他文件夹（rfqs、orders）一致
- 可以利用现有的文件夹样式和图标
- 未来可以扩展为其他类型（如 'product'）

### 4. **children: []**

```typescript
children: []  // 空数组
```

**为什么不是 undefined？**
- `children: []` 表示可展开但无子节点
- `children: undefined` 表示不可展开
- 当前产品节点设为可展开（为未来扩展预留）

---

## 🚀 未来扩展

### 1. **产品子文件夹**

可以为产品添加子分类：
```typescript
children: [
  {
    id: `product-${product.id}-photo`,
    name: 'photo',
    type: 'folder',
    path: `${...}/products/${product.name}/photo`,
    children: []
  },
  {
    id: `product-${product.id}-specification`,
    name: 'specification',
    type: 'folder',
    path: `${...}/products/${product.name}/specification`,
    children: []
  },
]
```

### 2. **产品图标**

区分产品节点和普通文件夹：
```typescript
const getNodeIcon = (node: TreeNode) => {
  if (node.id.startsWith('product-')) {
    return <Package className="h-4 w-4" />  // 产品图标
  }
  return <Folder className="h-4 w-4" />
}
```

### 3. **产品数量显示**

显示每个产品的文件数量：
```typescript
name: `${product.name} (${fileCount})`
// 例如: "Widget Pro (8)"
```

### 4. **懒加载优化**

只在展开时查询：
```typescript
const handleNodeExpand = async (nodeId: string) => {
  if (nodeId.startsWith('folder-') && nodeId.includes('-products')) {
    const projectId = extractProjectId(nodeId)
    const products = await loadProductsByProject(projectId)
    updateNodeChildren(nodeId, products)
  }
}
```

---

## 📊 数据库查询

### 当前实现

```sql
-- 1. 查询客户
SELECT id, name, short_name FROM customers ORDER BY name;

-- 2. 查询项目
SELECT id, name, customer_id FROM projects ORDER BY name;

-- 3. 查询产品 (新增)
SELECT id, name, project_id FROM products ORDER BY name;
```

**查询次数**：3 次

### 优化方案（如需要）

```sql
-- 使用 JOIN 一次查询所有数据
SELECT 
  c.id as customer_id,
  c.name as customer_name,
  c.short_name,
  p.id as project_id,
  p.name as project_name,
  pr.id as product_id,
  pr.name as product_name
FROM customers c
LEFT JOIN projects p ON p.customer_id = c.id
LEFT JOIN products pr ON pr.project_id = p.id
ORDER BY c.name, p.name, pr.name;
```

**查询次数**：1 次

---

## ✅ 完成状态

- [x] 查询所有产品
- [x] 为每个项目匹配产品
- [x] 构建产品节点结构
- [x] 添加到 products 文件夹的 children
- [x] 产品节点可点击选择
- [ ] 测试展开交互
- [ ] 测试文件显示
- [ ] 测试路径匹配

---

**修复时间**: 2024-12-02  
**版本**: v5.2.0  
**状态**: ✅ 已修改，等待测试
