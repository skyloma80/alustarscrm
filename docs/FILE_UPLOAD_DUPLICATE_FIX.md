# 文件上传重复名称处理

## 🐛 问题描述

**错误信息**：
```
StorageApiError: The resource already exists
```

**原因**：
- 上传相同名称的文件到同一位置时，Supabase Storage 会报错
- 原代码设置了 `upsert: false`，不允许覆盖已存在的文件

**场景示例**：
```
1. 上传 contract.pdf 到 American Import Solutions LLC/
   ✅ 成功

2. 再次上传 contract.pdf 到同一位置
   ❌ 错误: The resource already exists
```

---

## ✅ 解决方案

### 自动文件名去重

当检测到文件已存在时，自动在文件名后添加时间戳，避免冲突。

---

## 🔧 实现逻辑

### 修改文件
**`lib/supabase/storage.ts`** - `uploadFileWithHierarchy` 函数

### 核心流程

```typescript
1. 首次尝试上传
   ↓
2. 检查是否返回 "already exists" 错误
   ↓
3. 如果文件已存在：
   a. 分离文件名和扩展名
   b. 添加时间戳
   c. 重新组合路径
   d. 重试上传
   ↓
4. 成功上传
```

### 代码实现

```typescript
// 首次尝试上传
const firstAttempt = await supabase.storage
  .from(bucket)
  .upload(path, file, {
    cacheControl: '3600',
    upsert: false
  })

uploadData = firstAttempt.data
uploadError = firstAttempt.error

// 如果文件已存在，添加时间戳重试
if (uploadError && uploadError.message?.includes('already exists')) {
  console.log('⚠️ 文件已存在，添加时间戳重试...')
  
  // 分离文件名和扩展名
  const lastSlashIndex = path.lastIndexOf('/')
  const dirPath = path.substring(0, lastSlashIndex)
  const fileName = path.substring(lastSlashIndex + 1)
  const lastDotIndex = fileName.lastIndexOf('.')
  
  let baseName = fileName
  let extension = ''
  
  if (lastDotIndex > 0) {
    baseName = fileName.substring(0, lastDotIndex)
    extension = fileName.substring(lastDotIndex)
  }
  
  // 添加时间戳
  const timestamp = Date.now()
  const newFileName = `${baseName}-${timestamp}${extension}`
  finalPath = `${dirPath}/${newFileName}`
  
  console.log(`📁 新路径: ${finalPath}`)
  
  // 重试上传
  const retryAttempt = await supabase.storage
    .from(bucket)
    .upload(finalPath, file, {
      cacheControl: '3600',
      upsert: false
    })
  
  uploadData = retryAttempt.data
  uploadError = retryAttempt.error
}
```

---

## 📊 效果对比

### 修改前

```
上传: contract.pdf
路径: American Import Solutions LLC/contract.pdf
结果: ✅ 成功

再次上传: contract.pdf
路径: American Import Solutions LLC/contract.pdf
结果: ❌ 错误: The resource already exists
```

### 修改后

```
上传: contract.pdf
路径: American Import Solutions LLC/contract.pdf
结果: ✅ 成功

再次上传: contract.pdf
首次尝试: American Import Solutions LLC/contract.pdf
结果: ⚠️ 文件已存在，添加时间戳重试...

重试上传: contract.pdf
路径: American Import Solutions LLC/contract-1733148123456.pdf
结果: ✅ 成功
```

---

## 🎯 文件名格式

### 时间戳格式
```typescript
timestamp = Date.now()  // 毫秒时间戳
// 例如: 1733148123456
```

### 文件名规则

**有扩展名**：
```
原文件: contract.pdf
冲突后: contract-1733148123456.pdf

原文件: photo.jpg
冲突后: photo-1733148234567.jpg
```

**无扩展名**：
```
原文件: README
冲突后: README-1733148123456
```

**多个点**：
```
原文件: my.file.pdf
冲突后: my.file-1733148123456.pdf
(只识别最后一个点作为扩展名分隔符)
```

---

## 🔄 完整流程示例

### 场景：多次上传同名文件

```
用户操作: 上传 spec.pdf 到 客户A/项目B/products/产品X/

第1次:
  尝试路径: 客户A/项目B/products/产品X/spec.pdf
  结果: ✅ 成功
  数据库: spec.pdf

第2次:
  尝试路径: 客户A/项目B/products/产品X/spec.pdf
  结果: ⚠️ 已存在
  新路径: 客户A/项目B/products/产品X/spec-1733148123456.pdf
  结果: ✅ 成功
  数据库: spec-1733148123456.pdf

第3次:
  尝试路径: 客户A/项目B/products/产品X/spec.pdf
  结果: ⚠️ 已存在
  新路径: 客户A/项目B/products/产品X/spec-1733148234567.pdf
  结果: ✅ 成功
  数据库: spec-1733148234567.pdf
```

---

## 💡 用户体验

### 1. **透明处理**
- 用户无需手动重命名
- 系统自动处理重复
- 控制台显示详细日志

### 2. **控制台日志**
```
📁 Generated hierarchical path: 客户A/项目B/spec.pdf
⚠️ 文件已存在，添加时间戳重试...
📁 新路径: 客户A/项目B/spec-1733148123456.pdf
✅ File uploaded successfully: 客户A/项目B/spec-1733148123456.pdf
```

### 3. **Toast 提示**
```
✅ 上传完成
成功: 1 个文件, 失败: 0 个文件
```

---

## 🎨 数据库记录

### files 表记录

**原始上传**：
```sql
name: "spec.pdf"
path: "客户A/项目B/products/产品X/spec.pdf"
```

**重复上传后**：
```sql
name: "spec-1733148123456.pdf"
path: "客户A/项目B/products/产品X/spec-1733148123456.pdf"
```

**注意**：
- ✅ `name` 字段使用最终文件名（包含时间戳）
- ✅ `path` 字段使用完整路径（包含时间戳）
- ✅ 保持一致性，避免混淆

---

## 🔒 为什么不使用 `upsert: true`？

### 方案对比

**方案 A：upsert: true（覆盖）**
```typescript
upload(path, file, { upsert: true })
```
❌ 问题：
- 会覆盖原有文件
- 可能丢失重要数据
- 其他地方引用的旧文件会失效

**方案 B：添加时间戳（推荐）** ✅
```typescript
// 检测冲突 → 重命名 → 重试
finalPath = `${baseName}-${timestamp}${extension}`
```
✅ 优势：
- 保留所有版本
- 不丢失数据
- 可追溯历史

---

## 🚀 后续优化建议

### 1. **更友好的文件名**
```typescript
// 当前
spec-1733148123456.pdf

// 优化为
spec-v2.pdf
spec-v3.pdf
```

### 2. **提示用户**
```typescript
toast({
  title: '文件已存在',
  description: '已自动重命名为: spec-1733148123456.pdf'
})
```

### 3. **版本管理**
- 在数据库中记录版本号
- 允许查看历史版本
- 支持版本回滚

### 4. **允许用户选择**
```tsx
<Dialog>
  <DialogTitle>文件已存在</DialogTitle>
  <DialogContent>
    <Button onClick={replace}>覆盖</Button>
    <Button onClick={rename}>重命名</Button>
    <Button onClick={cancel}>取消</Button>
  </DialogContent>
</Dialog>
```

---

## 🧪 测试建议

### 测试场景

1. **首次上传新文件**
   - ✅ 应该成功
   - ✅ 文件名不变

2. **重复上传同名文件**
   - ✅ 应该成功
   - ✅ 文件名添加时间戳

3. **无扩展名文件**
   - ✅ 应该成功
   - ✅ 时间戳添加到末尾

4. **多个点的文件名**
   - ✅ 应该成功
   - ✅ 只在最后一个点前添加时间戳

---

## 📋 相关文件

- **修改文件**: `lib/supabase/storage.ts`
- **受影响函数**: `uploadFileWithHierarchy`
- **调用位置**: 
  - `app/files/_components/files-content-new.tsx` - 网盘上传
  - 其他文件上传相关功能

---

**修复时间**: 2024-12-02  
**版本**: v3.5.0  
**状态**: ✅ 已修复
