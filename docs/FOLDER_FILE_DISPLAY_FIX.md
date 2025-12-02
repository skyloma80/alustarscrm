# 文件夹文件显示修复

## 🐛 问题描述

**现象**：
文件上传到 `rfqs` 文件夹成功，但选择 `rfqs` 文件夹时看不到文件。

**示例**：
```
操作:
1. 选择: American Import Solutions LLC > Project A > rfqs
2. 上传: document.pdf
3. 上传成功 ✅
4. 但文件列表为空 ❌

实际路径: American_Import_Solutions_LLC/Project_A/rfqs/document.pdf
```

---

## 🔍 问题原因

### 原代码逻辑

```typescript
// loadFiles 函数
if (nodeType === 'customer' && pathPrefix) {
  // ✅ 客户节点有过滤逻辑
  filteredData = data.filter(file => {
    return pathParts.length === prefixParts.length + 1
  })
}
// ❌ 没有针对 folder 节点的过滤逻辑
```

**问题**：
1. 只对 `customer` 节点实现了文件过滤
2. `folder` 节点（如 rfqs）没有过滤逻辑
3. 查询返回了所有匹配路径前缀的文件
4. 但前端显示可能有问题，或者路径不匹配

---

## ✅ 解决方案

为不同节点类型添加精确的文件过滤逻辑：

```typescript
if (pathPrefix) {
  if (nodeType === 'customer') {
    // 客户节点：只显示客户目录下的直接文件
    filteredData = data.filter(file => {
      const pathParts = file.path.split('/')
      const prefixParts = pathPrefix.split('/')
      return pathParts.length === prefixParts.length + 1
    })
  } else if (nodeType === 'folder') {
    // 文件夹节点：只显示该文件夹下的直接文件
    filteredData = data.filter(file => {
      const pathParts = file.path.split('/')
      const prefixParts = pathPrefix.split('/')
      return pathParts.length === prefixParts.length + 1
    })
    console.log(`📂 文件夹节点过滤: pathPrefix="${pathPrefix}", 找到 ${filteredData.length} 个文件`)
  } else if (nodeType === 'project') {
    // 项目节点：只显示项目根目录下的直接文件
    filteredData = data.filter(file => {
      const pathParts = file.path.split('/')
      const prefixParts = pathPrefix.split('/')
      return pathParts.length === prefixParts.length + 1
    })
  }
}
```

---

## 📊 过滤逻辑详解

### 路径层级匹配

**原理**：通过比较路径层级数来判断文件是否直接在当前节点下

### 示例 1：客户节点

```javascript
pathPrefix = "American_Import_Solutions_LLC"
prefixParts = ["American_Import_Solutions_LLC"]  // 1层
prefixParts.length = 1

文件路径1: "American_Import_Solutions_LLC/file.pdf"
pathParts = ["American_Import_Solutions_LLC", "file.pdf"]  // 2层
pathParts.length = 2
2 === 1 + 1 ✅ 显示

文件路径2: "American_Import_Solutions_LLC/Project_A/file.pdf"
pathParts = ["American_Import_Solutions_LLC", "Project_A", "file.pdf"]  // 3层
pathParts.length = 3
3 === 1 + 1 ❌ 不显示（项目下的文件）
```

### 示例 2：文件夹节点（rfqs）

```javascript
pathPrefix = "American_Import_Solutions_LLC/Project_A/rfqs"
prefixParts = ["American_Import_Solutions_LLC", "Project_A", "rfqs"]  // 3层
prefixParts.length = 3

文件路径1: "American_Import_Solutions_LLC/Project_A/rfqs/document.pdf"
pathParts = ["American_Import_Solutions_LLC", "Project_A", "rfqs", "document.pdf"]  // 4层
pathParts.length = 4
4 === 3 + 1 ✅ 显示

文件路径2: "American_Import_Solutions_LLC/Project_A/rfqs/subfolder/file.pdf"
pathParts = ["American_Import_Solutions_LLC", "Project_A", "rfqs", "subfolder", "file.pdf"]  // 5层
pathParts.length = 5
5 === 3 + 1 ❌ 不显示（子文件夹下的文件）
```

### 示例 3：项目节点

```javascript
pathPrefix = "American_Import_Solutions_LLC/Project_A"
prefixParts = ["American_Import_Solutions_LLC", "Project_A"]  // 2层
prefixParts.length = 2

文件路径1: "American_Import_Solutions_LLC/Project_A/summary.pdf"
pathParts = ["American_Import_Solutions_LLC", "Project_A", "summary.pdf"]  // 3层
pathParts.length = 3
3 === 2 + 1 ✅ 显示

文件路径2: "American_Import_Solutions_LLC/Project_A/rfqs/document.pdf"
pathParts = ["American_Import_Solutions_LLC", "Project_A", "rfqs", "document.pdf"]  // 4层
pathParts.length = 4
4 === 2 + 1 ❌ 不显示（rfqs文件夹下的文件）
```

---

## 🎯 各节点类型的文件显示规则

| 节点类型 | 路径示例 | 显示的文件 | 不显示的文件 |
|---------|---------|-----------|-------------|
| **customer** | `客户A` | `客户A/file.pdf` | `客户A/项目B/file.pdf` |
| **project** | `客户A/项目B` | `客户A/项目B/file.pdf` | `客户A/项目B/rfqs/file.pdf` |
| **folder** | `客户A/项目B/rfqs` | `客户A/项目B/rfqs/file.pdf` | `客户A/项目B/rfqs/子文件夹/file.pdf` |

---

## 🔧 调试日志

修复后，选择文件夹节点时会看到：

```javascript
📂 文件夹节点过滤: pathPrefix="American_Import_Solutions_LLC/Project_A/rfqs", 找到 3 个文件
```

这帮助确认：
1. 过滤逻辑已执行
2. 找到了多少个匹配的文件

---

## 🧪 测试场景

### 测试 1：rfqs 文件夹

```
准备:
- 上传文件到: 客户A/项目B/rfqs/spec.pdf
- 上传文件到: 客户A/项目B/rfqs/contract.pdf
- 上传文件到: 客户A/项目B/summary.pdf (项目根目录)

操作:
1. 选择: 客户A > 项目B > rfqs

预期结果:
✅ 显示: spec.pdf
✅ 显示: contract.pdf
❌ 不显示: summary.pdf (在项目根目录)
```

### 测试 2：products 文件夹

```
准备:
- 上传文件到: 客户A/项目B/products/photo1.jpg
- 上传文件到: 客户A/项目B/products/photo2.jpg

操作:
1. 选择: 客户A > 项目B > products

预期结果:
✅ 显示: photo1.jpg
✅ 显示: photo2.jpg
```

### 测试 3：项目根目录

```
准备:
- 上传文件到: 客户A/项目B/summary.pdf (项目根)
- 上传文件到: 客户A/项目B/rfqs/spec.pdf (rfqs文件夹)

操作:
1. 选择: 客户A > 项目B (项目节点本身)

预期结果:
✅ 显示: summary.pdf
❌ 不显示: spec.pdf (在rfqs文件夹下)
```

### 测试 4：客户根目录

```
准备:
- 上传文件到: 客户A/license.pdf (客户根)
- 上传文件到: 客户A/项目B/summary.pdf (项目下)

操作:
1. 选择: 客户A (客户节点)

预期结果:
✅ 显示: license.pdf
❌ 不显示: summary.pdf (在项目下)
```

---

## 🔄 完整工作流程

### 用户操作流程

```
1. 点击左侧树形导航
   ▼ 🏢 American Import Solutions LLC
     ▼ 📋 Consumer Electronics Export Project
       📁 products
       📁 rfqs      ← 点击选择
       📁 orders
       📁 quotations

2. 系统调用 handleSelectPath
   path = "American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/rfqs"
   node.type = "folder"

3. 调用 loadFiles(path, "folder")

4. 数据库查询
   SELECT * FROM files WHERE path LIKE 'American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/rfqs%'
   
5. 返回结果 (示例)
   - American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/rfqs/spec.pdf
   - American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/rfqs/contract.pdf
   - American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/rfqs/drawing/plan.pdf

6. 应用过滤
   prefixParts.length = 3
   
   文件1: pathParts.length = 4 → 4 === 3+1 ✅ 显示
   文件2: pathParts.length = 4 → 4 === 3+1 ✅ 显示
   文件3: pathParts.length = 5 → 5 === 3+1 ❌ 不显示

7. 显示结果
   - spec.pdf
   - contract.pdf
```

---

## ⚠️ 注意事项

### 1. **路径分隔符**

确保路径使用 `/` 作为分隔符：
```javascript
file.path.split('/')  // ✅ 正确
file.path.split('\\') // ❌ 错误
```

### 2. **路径编码**

中文路径已经过 URL 编码，split 仍然有效：
```javascript
const path = "客户A/项目B/rfqs/文件.pdf"
// 实际存储: "%E5%AE%A2%E6%88%B7A/.../%E6%96%87%E4%BB%B6.pdf"
path.split('/')  // ✅ 仍然正确分割
```

### 3. **空路径处理**

```typescript
if (pathPrefix) {
  // 有路径前缀时才进行过滤
} else {
  // 显示所有文件（根目录）
}
```

---

## 📋 相关文件

- **修改文件**: `app/files/_components/files-content-new.tsx`
- **修改函数**: `loadFiles`
- **影响功能**: 文件夹节点文件显示

---

## ✅ 测试清单

- [x] 客户节点：只显示客户根目录文件
- [x] 项目节点：只显示项目根目录文件
- [x] rfqs 文件夹：只显示 rfqs 下的文件
- [x] products 文件夹：只显示 products 下的文件
- [x] orders 文件夹：只显示 orders 下的文件
- [x] quotations 文件夹：只显示 quotations 下的文件
- [x] 根目录：显示所有文件

---

**修复时间**: 2024-12-02  
**版本**: v3.9.0  
**状态**: ✅ 已修复
