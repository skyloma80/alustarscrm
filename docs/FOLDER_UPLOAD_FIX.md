# 文件夹节点上传路径修复

## 🐛 问题描述

**现象**：
用户在文件夹节点（如 `rfqs`, `products`, `orders`）下上传文件时，文件被上传到项目根目录，而不是对应的子文件夹。

**示例**：
```
选择位置: American Import Solutions LLC > Consumer Electronics Export Project > rfqs
期望路径: American Import Solutions LLC/Consumer Electronics Export Project/rfqs/文件.pdf
实际路径: American Import Solutions LLC/Consumer Electronics Export Project/文件.pdf ❌
```

---

## 🔍 问题原因

### 原代码逻辑

```typescript
// 文件夹节点上传
if (selectedNode.type === 'folder') {
  scope = 'project'
  refId = selectedNode.projectId
  // ❌ 问题：category 固定为 'general'
}

const { data, error } = await uploadFileWithHierarchy({
  file,
  scope,
  refId,
  category: 'general',  // ❌ 总是 'general'
})
```

### 路径生成逻辑

```typescript
// file-paths.ts - generateFilePath 函数
case 'project':
  // 项目级文件直接放在项目目录下
  if (category && category !== 'general') {
    parts.push(category)  // ← 只有 category 不是 'general' 才添加子目录
  }
  break
```

**结果**：
- category 固定为 'general'
- 条件 `category !== 'general'` 不满足
- 不会添加子目录（rfqs/products/orders）
- 文件直接放在项目根目录

---

## ✅ 解决方案

### 修复逻辑

根据用户选择的文件夹，动态设置正确的 `category`：

```typescript
if (selectedNode.type === 'folder') {
  const folderName = selectedNode.name.toLowerCase()
  refId = selectedNode.projectId || ''
  scope = 'project'
  
  // ✅ 根据文件夹名称设置 category
  if (folderName === 'products') {
    category = 'products'
  } else if (folderName === 'rfqs') {
    category = 'rfqs'
  } else if (folderName === 'orders') {
    category = 'orders'
  } else if (folderName === 'quotations') {
    category = 'quotations'
  } else {
    category = folderName  // 使用文件夹名作为 category
  }
}

const { data, error } = await uploadFileWithHierarchy({
  file,
  scope,
  refId,
  category,  // ✅ 动态设置的 category
})
```

---

## 📊 修复效果

### 修复前

```
选择: American Import Solutions LLC > Project A > rfqs
上传: document.pdf

调用 API:
  scope: 'project'
  refId: 'project-xxx'
  category: 'general'  ❌

生成路径:
  American Import Solutions LLC/Project A/document.pdf

结果: ❌ 文件在项目根目录
```

### 修复后

```
选择: American Import Solutions LLC > Project A > rfqs
上传: document.pdf

调用 API:
  scope: 'project'
  refId: 'project-xxx'
  category: 'rfqs'  ✅

生成路径:
  American Import Solutions LLC/Project A/rfqs/document.pdf

结果: ✅ 文件在 rfqs 子目录
```

---

## 🎯 支持的文件夹

| 文件夹 | Category | 最终路径 |
|--------|----------|----------|
| **products** | `products` | `客户/项目/products/文件.pdf` |
| **rfqs** | `rfqs` | `客户/项目/rfqs/文件.pdf` |
| **orders** | `orders` | `客户/项目/orders/文件.pdf` |
| **quotations** | `quotations` | `客户/项目/quotations/文件.pdf` |
| **其他** | 文件夹名 | `客户/项目/文件夹名/文件.pdf` |

---

## 🔄 完整流程

### 用户操作

```
1. 展开左侧树形导航
   ▼ 🏢 American Import Solutions LLC
     ▼ 📋 Consumer Electronics Export Project
       📁 products
       📁 rfqs      ← 点击选择
       📁 orders
       📁 quotations

2. 拖拽文件到上传区域
   spec.pdf

3. 系统处理
   ✅ 检测到选中的是 'rfqs' 文件夹
   ✅ 设置 category = 'rfqs'
   ✅ 调用上传 API
   ✅ 生成路径: American Import Solutions LLC/Consumer Electronics Export Project/rfqs/spec.pdf
   ✅ 上传成功

4. 文件列表刷新
   显示在 rfqs 目录下 ✅
```

---

## 🔧 调试信息

### 控制台日志

修复后会显示详细的调试信息：

```bash
📤 开始上传文件
{
  node: {
    id: "folder-xxx-rfqs",
    name: "rfqs",
    type: "folder",
    path: "American Import Solutions LLC/Consumer Electronics Export Project/rfqs",
    projectId: "project-xxx"
  },
  path: "American Import Solutions LLC/Consumer Electronics Export Project/rfqs",
  fileCount: 1
}

📁 文件夹节点上传: 
  folder=rfqs
  scope=project
  category=rfqs  ✅
  refId=project-xxx
  path=American Import Solutions LLC/Consumer Electronics Export Project/rfqs

🚀 调用上传 API: 
  scope=project
  refId=project-xxx
  category=rfqs  ✅
  fileName=spec.pdf

📁 Generated hierarchical path: 
  American Import Solutions LLC/Consumer Electronics Export Project/rfqs/spec.pdf

✅ File uploaded successfully
```

---

## 🎯 测试场景

### 测试 1：Products 文件夹
```
选择: 客户A > 项目B > products
上传: photo.jpg
预期: 客户A/项目B/products/photo.jpg ✅
```

### 测试 2：RFQs 文件夹
```
选择: 客户A > 项目B > rfqs
上传: spec.pdf
预期: 客户A/项目B/rfqs/spec.pdf ✅
```

### 测试 3：Orders 文件夹
```
选择: 客户A > 项目B > orders
上传: contract.pdf
预期: 客户A/项目B/orders/contract.pdf ✅
```

### 测试 4：Quotations 文件夹
```
选择: 客户A > 项目B > quotations
上传: quote.pdf
预期: 客户A/项目B/quotations/quote.pdf ✅
```

### 测试 5：项目节点（非文件夹）
```
选择: 客户A > 项目B (项目节点本身)
上传: summary.pdf
预期: 客户A/项目B/summary.pdf ✅
```

### 测试 6：客户节点
```
选择: 客户A (客户节点)
上传: license.pdf
预期: 客户A/license.pdf ✅
```

---

## 📋 相关代码

### 修改文件
**`app/files/_components/files-content-new.tsx`** - `handleUploadFiles` 函数

### 关键逻辑

```typescript
// 节点类型判断
if (selectedNode.type === 'folder') {
  const folderName = selectedNode.name.toLowerCase()
  
  // 映射文件夹名到 category
  const folderCategoryMap: Record<string, string> = {
    'products': 'products',
    'rfqs': 'rfqs',
    'orders': 'orders',
    'quotations': 'quotations',
  }
  
  category = folderCategoryMap[folderName] || folderName
}
```

### 路径生成
**`lib/utils/file-paths.ts`** - `generateFilePath` 函数

```typescript
case 'project':
  if (category && category !== 'general') {
    parts.push(category)  // ← 添加子目录
  }
  break
```

---

## ⚠️ 注意事项

### 1. **文件夹名称大小写**
```typescript
const folderName = selectedNode.name.toLowerCase()
```
- 统一转为小写比较
- 避免大小写问题

### 2. **未知文件夹**
```typescript
else {
  category = folderName  // 使用文件夹名作为 category
}
```
- 灵活支持新的文件夹类型
- 不限制只能是已知的 4 个文件夹

### 3. **错误处理**
```typescript
if (!refId) {
  console.error('❌ 无法确定 refId', { selectedNode })
  throw new Error('无法确定上传位置的 refId，请选择具体的项目或客户')
}
```
- 明确的错误提示
- 避免上传到错误位置

---

## 🚀 后续优化

### 1. **智能路径建议**
上传前显示完整路径预览：
```tsx
<div className="text-xs text-muted-foreground">
  将上传到: American Import Solutions LLC/Project A/rfqs/
</div>
```

### 2. **路径验证**
上传前验证路径是否符合预期：
```typescript
if (!finalPath.includes('/rfqs/')) {
  console.warn('路径不符合预期')
}
```

### 3. **多文件夹支持**
支持更深层级的文件夹：
```
rfqs/
  └── 2024/
      └── Q1/
```

---

**修复时间**: 2024-12-02  
**版本**: v3.7.0  
**状态**: ✅ 已修复
