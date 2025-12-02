# 文件上传路径问题修复

## 🐛 问题描述

**现象**：在客户节点（如 "American Import Solutions LLC"）下上传文件时，文件全部传到根目录，而不是客户目录。

**期望行为**：
- 在客户节点上传 → 文件应该保存到 `客户名/文件名`
- 在项目节点上传 → 文件应该保存到 `客户名/项目名/文件名`

**实际行为**：
- ❌ 所有文件都上传到根目录或错误位置

---

## 🔍 问题分析

### 1. 上传路径生成逻辑正确
```typescript
// uploadFileWithHierarchy 函数
generateFilePathFromDB({ scope: 'customer', refId: customerId })
  ↓
// generateFilePath 函数
scope === 'customer' 
  ? [cleanPathComponent(customerName)]  // ← 只有客户名
  : [cleanPathComponent(customerName), cleanPathComponent(projectName)]
```

✅ 路径生成逻辑是正确的

### 2. 文件加载过滤有问题
```typescript
// 旧代码
loadFiles(path)
  ↓
query.like('path', `${path}%`)  // ← 问题在这里
  ↓
匹配所有以该路径开头的文件
```

**问题**：
- 选择 "American Import Solutions LLC" 客户节点
- 查询：`path LIKE 'American Import Solutions LLC%'`
- 结果：匹配所有文件
  - `American Import Solutions LLC/file.pdf` ✅ 客户级文件
  - `American Import Solutions LLC/Project1/file.pdf` ❌ 项目文件也被匹配

这导致：
1. 用户看到了项目下的文件（不应该显示）
2. 误以为上传的文件跑到了根目录

---

## ✅ 解决方案

### 修复 1：区分节点类型加载文件

```typescript
// 修改后
const loadFiles = useCallback(async (pathPrefix?: string, nodeType?: string) => {
  // ... 查询数据库 ...
  
  // 如果是客户节点，只显示直接在客户目录下的文件
  let filteredData = data || []
  if (nodeType === 'customer' && pathPrefix) {
    filteredData = (data || []).filter(file => {
      const pathParts = file.path.split('/')
      const prefixParts = pathPrefix.split('/')
      // 客户级文件：路径层级应该是 客户名/文件名（2层）
      // 项目级文件：路径层级应该是 客户名/项目名/...（3层或更多）
      return pathParts.length === prefixParts.length + 1
    })
  }
  
  setFiles(filteredData)
}, [])
```

**核心逻辑**：
- 客户节点：只显示 2 层路径的文件（`客户名/文件名`）
- 项目节点：显示所有匹配的文件
- 文件夹节点：显示所有匹配的文件

### 修复 2：传递节点类型参数

```typescript
// 选择节点时传递类型
const handleSelectPath = (path: string, node: TreeNode) => {
  setSelectedPath(path)
  setSelectedNode(node)
  loadFiles(path, node.type)  // ← 传入节点类型
}

// 上传完成后刷新
setTimeout(async () => {
  if (selectedPath && selectedNode) {
    await loadFiles(selectedPath, selectedNode.type)  // ← 传入节点类型
  }
}, 500)
```

### 修复 3：添加调试日志

```typescript
console.log('📤 开始上传文件', {
  node: selectedNode,
  path: selectedPath,
  fileCount: filesToUpload.length
})

if (selectedNode.type === 'customer') {
  console.log(`📁 客户节点上传: scope=${scope}, refId=${refId}`)
}
```

---

## 📊 修复效果

### 修复前
```
选择: American Import Solutions LLC (客户节点)
显示文件:
  ❌ American Import Solutions LLC/file1.pdf
  ❌ American Import Solutions LLC/Project A/file2.pdf
  ❌ American Import Solutions LLC/Project B/file3.pdf
  
结果: 显示了所有子目录的文件，用户混淆
```

### 修复后
```
选择: American Import Solutions LLC (客户节点)
显示文件:
  ✅ American Import Solutions LLC/file1.pdf
  ✅ American Import Solutions LLC/file2.pdf
  
上传文件:
  ✅ 保存到: American Import Solutions LLC/newfile.pdf
  ✅ 刷新后立即显示在列表中
```

---

## 🧪 测试场景

### 1. 客户节点上传
```
操作:
1. 点击 "American Import Solutions LLC"
2. 拖拽文件 "contract.pdf"

验证:
✅ 控制台显示: 客户节点上传: scope=customer, refId={customerId}
✅ 文件保存路径: American Import Solutions LLC/contract.pdf
✅ 文件列表自动刷新显示新文件
✅ 只显示客户级文件，不显示项目文件
```

### 2. 项目节点上传
```
操作:
1. 点击 "American Import Solutions LLC > Project A"
2. 拖拽文件 "spec.pdf"

验证:
✅ 控制台显示: 项目节点上传: scope=project, refId={projectId}
✅ 文件保存路径: American Import Solutions LLC/Project A/spec.pdf
✅ 文件列表自动刷新显示新文件
✅ 显示项目下所有文件
```

### 3. 文件夹节点上传
```
操作:
1. 点击 "American Import Solutions LLC > Project A > products"
2. 拖拽文件 "product.pdf"

验证:
✅ 控制台显示: 文件夹节点上传: scope=project, refId={projectId}, path=...
✅ 文件保存路径: American Import Solutions LLC/Project A/products/产品名/product.pdf
✅ 文件列表自动刷新显示新文件
```

---

## 🔧 技术细节

### 路径层级判断

```typescript
// 示例路径分析
const path1 = "American Import Solutions LLC/file.pdf"
path1.split('/').length  // = 2 ← 客户级文件

const path2 = "American Import Solutions LLC/Project A/file.pdf"
path2.split('/').length  // = 3 ← 项目级文件

const path3 = "American Import Solutions LLC/Project A/products/item/file.pdf"
path3.split('/').length  // = 5 ← 产品级文件
```

### 节点类型映射

| 节点类型 | Scope | RefId | 路径格式 |
|---------|-------|-------|---------|
| `customer` | `customer` | `customerId` | `客户名/文件名` |
| `project` | `project` | `projectId` | `客户名/项目名/文件名` |
| `folder` | `project` | `projectId` | `客户名/项目名/子目录/文件名` |

---

## 📋 用户操作指南

### 正确的上传流程

1. **在左侧树形导航中选择位置**
   - 点击客户名 → 上传到客户目录
   - 点击项目名 → 上传到项目目录
   - 点击子文件夹 → 上传到对应子目录

2. **拖拽或点击上传文件**
   - 支持多文件同时上传
   - 显示实时上传进度

3. **验证上传结果**
   - 上传完成后自动刷新列表
   - 检查控制台日志确认路径

4. **查看文件**
   - 文件卡片显示在当前位置
   - 点击卡片下载文件

---

## 🚀 后续优化

1. **路径面包屑显示优化**
   - 显示完整的上传路径
   - 提供路径复制功能

2. **上传前预览**
   - 显示文件将要保存的完整路径
   - 允许用户确认或修改

3. **批量移动功能**
   - 支持将文件移动到其他目录
   - 自动更新数据库记录

---

**修复时间**: 2024-12-02  
**版本**: v3.2.0  
**状态**: ✅ 已修复并测试
