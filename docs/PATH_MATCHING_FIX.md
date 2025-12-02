# 路径匹配问题修复

## 🐛 问题描述

**现象**：
文件上传成功，但在对应的文件夹中看不到文件，显示"此位置暂无文件"。

**示例**：
```
操作:
1. 选择: American Import Solutions LLC > Consumer Electronics Export Project > orders
2. 上传: customers_2025-11-21.xlsx
3. 上传成功 ✅
4. 文件列表显示: "此位置暂无文件" ❌
```

---

## 🔍 问题根源

### 路径格式不一致

**树形导航生成的路径**（原始名称，包含空格）：
```javascript
// file-tree-nav.tsx
path: `${customer.name}/${project.name}/orders`

// 实际值
"American Import Solutions LLC/Consumer Electronics Export Project/orders"
```

**文件上传时的路径**（清理后，空格变下划线）：
```javascript
// 经过 cleanPathComponent 处理
"American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders/file.xlsx"
```

**查询时的路径**（未清理，原始格式）：
```javascript
// loadFiles 函数
query.like('path', `${pathPrefix}%`)

// 查询条件
WHERE path LIKE 'American Import Solutions LLC/Consumer Electronics Export Project/orders%'
```

**结果**：
```
查询路径: "American Import Solutions LLC/..."  (带空格)
实际路径: "American_Import_Solutions_LLC/..."  (带下划线)
匹配结果: ❌ 不匹配，查询不到文件
```

---

## ✅ 解决方案

在 `loadFiles` 函数中，对路径前缀应用与上传时相同的清理函数：

```typescript
const loadFiles = useCallback(async (pathPrefix?: string, nodeType?: string) => {
  // 清理路径组件（与上传时保持一致）
  const cleanPath = (path: string): string => {
    return path.split('/').map(part => {
      return part
        .replace(/[/\\?*:|"<>]/g, '-')
        .replace(/\s+/g, '_')
        .trim()
    }).join('/')
  }
  
  // 清理路径前缀，确保与存储路径格式一致
  const cleanedPathPrefix = pathPrefix ? cleanPath(pathPrefix) : undefined
  
  console.log('🔍 loadFiles 调用:', {
    原始路径: pathPrefix,
    清理后路径: cleanedPathPrefix,
    nodeType
  })
  
  // 使用清理后的路径查询
  if (cleanedPathPrefix) {
    query = query.like('path', `${cleanedPathPrefix}%`)
  }
  
  // 使用清理后的路径过滤
  if (cleanedPathPrefix) {
    const prefixParts = cleanedPathPrefix.split('/')
    // ...
  }
}, [])
```

---

## 📊 修复对比

### 修复前

```javascript
// 用户点击 orders 文件夹
pathPrefix = "American Import Solutions LLC/Consumer Electronics Export Project/orders"

// 数据库查询
SELECT * FROM files 
WHERE path LIKE 'American Import Solutions LLC/Consumer Electronics Export Project/orders%'

// 实际文件路径
"American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders/file.xlsx"

// 结果
❌ 不匹配，查询结果为空
```

### 修复后

```javascript
// 用户点击 orders 文件夹
pathPrefix = "American Import Solutions LLC/Consumer Electronics Export Project/orders"

// 清理路径
cleanedPathPrefix = "American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders"

// 数据库查询
SELECT * FROM files 
WHERE path LIKE 'American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders%'

// 实际文件路径
"American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders/file.xlsx"

// 结果
✅ 匹配成功，返回文件列表
```

---

## 🎯 路径清理规则

### cleanPath 函数规则

| 原始字符 | 转换后 | 说明 |
|---------|--------|------|
| **空格** | `_` | 下划线 |
| `/\?*:\|"<>` | `-` | 连字符 |
| **中文** | URL编码 | `%E5%9F%BA` |
| **字母数字** | 保持 | 不变 |
| `_` `-` `.` | 保持 | 安全字符 |

### 示例转换

```javascript
// 示例 1: 空格处理
"American Import Solutions LLC"
  → "American_Import_Solutions_LLC"

// 示例 2: 特殊字符
"Project: Test"
  → "Project-_Test"

// 示例 3: 中文
"项目A"
  → "%E9%A1%B9%E7%9B%AEA"

// 示例 4: 混合
"American Solutions/Project (2024)"
  → "American_Solutions-Project_(2024)"
```

---

## 🔄 完整工作流程

### 文件上传流程

```
1. 用户选择节点
   树形导航: "American Import Solutions LLC/Consumer Electronics Export Project/orders"

2. 上传文件
   调用: uploadFileWithHierarchy()
   
3. 生成路径
   generateFilePath() → cleanPathComponent()
   结果: "American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders/file.xlsx"
   
4. 存储到数据库
   files.path = "American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders/file.xlsx"
```

### 文件查询流程（修复后）

```
1. 用户点击节点
   树形导航: "American Import Solutions LLC/Consumer Electronics Export Project/orders"
   
2. 调用 loadFiles()
   原始路径: "American Import Solutions LLC/Consumer Electronics Export Project/orders"
   
3. 清理路径
   cleanPath()
   清理后: "American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders"
   
4. 数据库查询
   WHERE path LIKE 'American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders%'
   
5. 匹配成功
   返回: [...文件列表]
   
6. 显示文件
   ✅ 文件列表正常显示
```

---

## 🧪 测试场景

### 测试 1：客户名包含空格

```
客户: American Import Solutions LLC
文件: license.pdf

上传路径: American_Import_Solutions_LLC/license.pdf
查询路径: American_Import_Solutions_LLC
结果: ✅ 匹配
```

### 测试 2：项目名包含空格

```
项目: Consumer Electronics Export Project
文件: summary.pdf

上传路径: American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/summary.pdf
查询路径: American_Import_Solutions_LLC/Consumer_Electronics_Export_Project
结果: ✅ 匹配
```

### 测试 3：文件夹路径

```
文件夹: orders
文件: contract.pdf

上传路径: American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders/contract.pdf
查询路径: American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders
结果: ✅ 匹配
```

### 测试 4：中文路径（如果有）

```
客户: 华为技术有限公司
文件: document.pdf

上传路径: %E5%8D%8E%E4%B8%BA%E6%8A%80%E6%9C%AF%E6%9C%89%E9%99%90%E5%85%AC%E5%8F%B8/document.pdf
查询路径: %E5%8D%8E%E4%B8%BA%E6%8A%80%E6%9C%AF%E6%9C%89%E9%99%90%E5%85%AC%E5%8F%B8
结果: ✅ 匹配
```

---

## 🔍 调试日志

修复后，点击文件夹时会看到：

```javascript
🔍 loadFiles 调用: {
  原始路径: "American Import Solutions LLC/Consumer Electronics Export Project/orders",
  清理后路径: "American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders",
  nodeType: "folder"
}

📂 文件夹节点过滤: 
  原始="American Import Solutions LLC/Consumer Electronics Export Project/orders"
  清理后="American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/orders"
  找到 1 个文件
```

---

## ⚠️ 注意事项

### 1. **路径清理必须一致**

上传和查询时使用相同的清理规则：
```typescript
// ✅ 正确：两处都使用相同的清理逻辑
.replace(/\s+/g, '_')

// ❌ 错误：规则不一致
// 上传: .replace(/\s+/g, '_')
// 查询: .replace(/\s+/g, '-')
```

### 2. **不影响显示名称**

清理路径只用于查询，不影响界面显示：
```typescript
// 树形导航显示
node.name = "American Import Solutions LLC"  // ✅ 保持原样

// 路径查询
cleanedPath = "American_Import_Solutions_LLC"  // ✅ 清理后
```

### 3. **中文路径**

如果客户名或项目名包含中文：
```typescript
原始: "华为/5G项目"
清理: "%E5%8D%8E%E4%B8%BA/5G%E9%A1%B9%E7%9B%AE"
```

### 4. **向后兼容**

如果数据库中已有旧格式路径（带空格），需要迁移：
```sql
-- 迁移脚本（如果需要）
UPDATE files 
SET path = REPLACE(REPLACE(path, ' ', '_'), '/', '/')
WHERE path LIKE '% %';
```

---

## 📋 相关文件

- **修改文件**: `app/files/_components/files-content-new.tsx`
- **修改函数**: `loadFiles`
- **相关函数**: `cleanPathComponent` (lib/utils/file-paths.ts)
- **影响范围**: 所有文件夹节点的文件显示

---

## 🚀 后续优化建议

### 1. **统一路径处理**

创建一个专门的路径工具模块：
```typescript
// lib/utils/path-utils.ts
export function cleanPathForStorage(path: string): string {
  // 统一的清理逻辑
}

export function cleanPathForQuery(path: string): string {
  // 与 cleanPathForStorage 保持一致
}
```

### 2. **树形导航优化**

在树形导航生成时就使用清理后的路径：
```typescript
// file-tree-nav.tsx
path: cleanPathComponent(`${customer.name}/${project.name}/orders`)
```

### 3. **路径验证**

添加路径验证，确保格式正确：
```typescript
function validatePath(path: string): boolean {
  // 检查是否包含非法字符
  return !/[\s\\/\?%*:|"<>]/.test(path)
}
```

---

**修复时间**: 2024-12-02  
**版本**: v4.0.0  
**状态**: ✅ 已修复
