# 产品文件上传路径错误修复

## 🐛 错误信息

```
StorageApiError: Invalid key: Unknown-Customer/Unknown-Project/products/PPP/photos/微信图片_2025-11-09_102405_087.png
```

## 🔍 问题分析

### 1. Unknown-Customer/Unknown-Project

**原因**：产品信息查询失败，导致使用默认值

**可能原因**：
- 产品记录不存在
- 产品没有关联 `project_id`
- 项目或客户记录被删除
- 数据库查询错误

### 2. photos vs photo

**路径中显示 `photos`**：
```
.../products/PPP/photos/...
```

**应该是 `photo`**（单数）：
```
.../products/PPP/photo/...
```

**原因**：代码中 category 映射错误
```typescript
// 错误
if (category === 'photo') parts.push('photos')

// 应该是
if (category === 'photo') parts.push('photo')
```

### 3. 中文文件名

文件名包含中文：`微信图片_2025-11-09_102405_087.png`

虽然我们已经添加了 URL 编码，但由于路径生成失败，中文文件名可能成为次要问题。

---

## ✅ 修复方案

### 修改 1：修正 category 映射

```typescript
// 修改前
case 'product':
  parts.push('products', cleanPathComponent(refName || 'unknown'))
  if (category === 'photo') parts.push('photos')      // ❌ 复数
  else if (category === 'drawing') parts.push('drawings')
  break

// 修改后
case 'product':
  parts.push('products', cleanPathComponent(refName || 'unknown'))
  if (category === 'photo') parts.push('photo')       // ✅ 单数
  else if (category === 'drawing') parts.push('drawing')
  else if (category === 'specification') parts.push('specification')
  else if (category && category !== 'general') parts.push(category)
  break
```

**变化**：
- ✅ `photo` → `photo`（单数）
- ✅ `drawing` → `drawing`（单数）
- ✅ 新增 `specification` 支持
- ✅ 通用 category 支持（任何非 general 的 category）

---

### 修改 2：添加调试日志

```typescript
case 'product': {
  console.log(`🔍 查询产品信息: refId=${refId}`)
  const { data: product, error: productError } = await supabase
    .from('products')
    .select('name, project_id, projects(name, customers(name, short_name))')
    .eq('id', refId)
    .single()
  
  if (productError) {
    console.error(`❌ 查询产品失败:`, productError)
  }
  
  console.log(`📦 产品数据:`, product)
  
  if (product) {
    refName = product.name
    console.log(`✅ 产品名称: ${refName}`)
    
    const project = (product as any).projects
    console.log(`📋 项目数据:`, project)
    
    if (project) {
      projectName = project.name
      const customer = project.customers
      console.log(`👤 客户数据:`, customer)
      
      customerName = customer?.short_name || customer?.name || customerName
      console.log(`✅ 最终客户名: ${customerName}, 项目名: ${projectName}`)
    } else {
      console.warn(`⚠️ 产品没有关联项目信息`)
    }
  } else {
    console.warn(`⚠️ 未找到产品: ${refId}`)
  }
  break
}
```

**日志输出示例（正常）**：
```javascript
🔍 查询产品信息: refId=prod-123
📦 产品数据: { name: "Widget Pro", project_id: "proj-456", projects: {...} }
✅ 产品名称: Widget Pro
📋 项目数据: { name: "Consumer Electronics Export Project", customers: {...} }
👤 客户数据: { name: "American Import Solutions LLC", short_name: "AIS" }
✅ 最终客户名: AIS, 项目名: Consumer Electronics Export Project
```

**日志输出示例（失败）**：
```javascript
🔍 查询产品信息: refId=prod-999
❌ 查询产品失败: { code: "PGRST116", message: "..." }
📦 产品数据: null
⚠️ 未找到产品: prod-999
```

---

## 🧪 排查步骤

### 1. 检查产品记录

```sql
SELECT id, name, project_id 
FROM products 
WHERE id = 'prod-123';
```

**检查项**：
- ✅ 产品记录存在
- ✅ `project_id` 不为 NULL
- ✅ `name` 字段有值

### 2. 检查项目记录

```sql
SELECT p.id, p.name, p.customer_id, c.name as customer_name, c.short_name
FROM products prod
JOIN projects p ON prod.project_id = p.id
LEFT JOIN customers c ON p.customer_id = c.id
WHERE prod.id = 'prod-123';
```

**检查项**：
- ✅ 项目记录存在
- ✅ 项目的 `customer_id` 不为 NULL
- ✅ 客户记录存在

### 3. 测试查询

在浏览器控制台执行：
```javascript
const { data, error } = await supabase
  .from('products')
  .select('name, project_id, projects(name, customers(name, short_name))')
  .eq('id', 'YOUR_PRODUCT_ID')
  .single()

console.log('产品数据:', data)
console.log('错误:', error)
```

---

## 🎯 完整工作流程

### 正常上传流程

```
用户上传产品图片
  ↓
调用 uploadFileWithHierarchy({
  file: image.jpg,
  scope: 'product',
  refId: 'prod-123',
  category: 'photo'
})
  ↓
generateFilePathFromDB({
  scope: 'product',
  refId: 'prod-123',
  category: 'photo',
  fileName: 'image.jpg'
})
  ↓
查询数据库:
  🔍 查询产品信息: refId=prod-123
  ↓
  📦 产品数据: { name: "Widget Pro", ... }
  ✅ 产品名称: Widget Pro
  ↓
  📋 项目数据: { name: "Consumer Electronics Export Project", ... }
  ↓
  👤 客户数据: { name: "...", short_name: "AIS" }
  ✅ 最终客户名: AIS, 项目名: Consumer Electronics Export Project
  ↓
generateFilePath({
  customerName: "AIS",
  projectName: "Consumer Electronics Export Project",
  scope: "product",
  category: "photo",
  refName: "Widget Pro",
  fileName: "image.jpg"
})
  ↓
生成路径:
  AIS/Consumer_Electronics_Export_Project/products/Widget_Pro/photo/image.jpg
  ↓
上传成功 ✅
```

### 失败流程（Unknown-Customer）

```
用户上传产品图片
  ↓
调用 uploadFileWithHierarchy({
  file: image.jpg,
  scope: 'product',
  refId: 'prod-999',  ← 不存在的 ID
  category: 'photo'
})
  ↓
generateFilePathFromDB()
  ↓
查询数据库:
  🔍 查询产品信息: refId=prod-999
  ↓
  ❌ 查询产品失败: 产品不存在
  📦 产品数据: null
  ⚠️ 未找到产品: prod-999
  ↓
使用默认值:
  customerName = "Unknown-Customer"
  projectName = "Unknown-Project"
  refName = "unknown"
  ↓
generateFilePath({
  customerName: "Unknown-Customer",
  projectName: "Unknown-Project",
  scope: "product",
  category: "photo",
  refName: "unknown",
  fileName: "image.jpg"
})
  ↓
生成路径:
  Unknown-Customer/Unknown-Project/products/unknown/photo/image.jpg
  ↓
上传失败 ❌ (Invalid key)
```

---

## ⚠️ 常见原因

### 1. 产品未关联项目

```sql
-- 检查
SELECT id, name, project_id 
FROM products 
WHERE project_id IS NULL;

-- 修复
UPDATE products 
SET project_id = 'correct-project-id'
WHERE id = 'prod-123';
```

### 2. 项目未关联客户

```sql
-- 检查
SELECT id, name, customer_id 
FROM projects 
WHERE customer_id IS NULL;

-- 修复
UPDATE projects 
SET customer_id = 'correct-customer-id'
WHERE id = 'proj-456';
```

### 3. 产品 ID 错误

```javascript
// 检查传入的 product ID
console.log('产品 ID:', params.id)

// 确认 URL 中的 ID 正确
// /products/[id]/edit → /products/prod-123/edit
```

### 4. 数据库关联错误

```sql
-- 检查外键约束
SELECT 
  tc.constraint_name, 
  tc.table_name, 
  kcu.column_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'products' 
  AND tc.constraint_type = 'FOREIGN KEY';
```

---

## 🔧 临时解决方案

如果查询失败，可以添加错误处理：

```typescript
case 'product': {
  const { data: product, error: productError } = await supabase
    .from('products')
    .select('name, project_id, projects(name, customers(name, short_name))')
    .eq('id', refId)
    .single()
  
  if (productError || !product) {
    // 返回错误而不是使用默认值
    return {
      path: null,
      error: new Error(`无法获取产品信息: ${refId}。请确保产品已关联到项目。`)
    }
  }
  
  // 继续正常流程...
}
```

---

## ✅ 测试清单

- [ ] 刷新浏览器，清除缓存
- [ ] 上传产品图片，查看控制台日志
- [ ] 验证产品记录的 `project_id` 不为空
- [ ] 验证项目记录的 `customer_id` 不为空
- [ ] 检查生成的路径是否正确
- [ ] 验证路径中使用的是 `photo` 而不是 `photos`
- [ ] 测试中文文件名上传

---

## 📋 相关文件

- **修改文件**: `lib/utils/file-paths.ts`
- **修改函数**: `generateFilePathFromDB` - product case
- **影响范围**: 产品图片和文档上传

---

**修复时间**: 2024-12-02  
**版本**: v5.3.0  
**状态**: ✅ 已修复 category 映射，已添加调试日志
