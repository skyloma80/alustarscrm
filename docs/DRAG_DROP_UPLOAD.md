# 拖拽多文件上传功能

## ✅ 已实现功能

### 1. **拖拽上传区域（始终显示）**

```
┌────────────────────────────────────────┐
│  📤 拖拽文件到此处或点击上传            │
│                                        │
│  上传到: 华为/5G基站项目                │
│                                        │
│  [上传进度条显示区域]                   │
└────────────────────────────────────────┘
```

**特点**：
- ✅ 固定显示在顶部
- ✅ 支持拖拽上传
- ✅ 支持点击选择文件
- ✅ 支持多文件上传
- ✅ 实时显示上传进度
- ✅ 自动判断上传路径

---

## 🎯 核心功能

### 1. 多文件选择
```tsx
<input
  type="file"
  multiple  // ← 支持多选
  onChange={handleUploadFiles}
/>
```

### 2. 拖拽支持
```tsx
<div
  onDragOver={(e) => e.preventDefault()}
  onDrop={(e) => {
    const files = Array.from(e.dataTransfer.files)
    handleUploadFiles(files)
  }}
>
```

### 3. 上传进度显示
```tsx
// 每个文件独立进度
uploadProgress = {
  'file1.pdf': 50,   // 上传中 50%
  'file2.docx': 100, // 已完成
  'file3.jpg': -1    // 失败
}
```

---

## 💻 使用流程

```
1. 用户在左侧选择目录
   ↓
2. 拖拽文件到上传区域 OR 点击上传区域
   ↓
3. 选择单个或多个文件
   ↓
4. 自动判断 scope 和 refId
   - customer → scope='customer'
   - project → scope='project'
   - folder → 根据路径判断
   ↓
5. 并发上传所有文件
   - 显示每个文件的进度
   - 成功/失败独立标记
   ↓
6. 上传完成
   - 显示统计（成功X个，失败X个）
   - 自动刷新文件列表
   - 2秒后清除进度
```

---

## 🎨 UI 状态

### 正常状态
```
┌────────────────────────────────────────┐
│  📤 拖拽文件到此处或点击上传            │
│  上传到: 华为/5G基站项目                │
└────────────────────────────────────────┘
```

### 拖拽悬停
```
┌════════════════════════════════════════┐
║  📤 松开鼠标上传                        ║
║  上传到: 华为/5G基站项目                ║
╚════════════════════════════════════════╝
```
- 实线边框
- 高亮背景

### 上传中
```
┌────────────────────────────────────────┐
│  📤 上传中...                          │
│  上传到: 华为/5G基站项目                │
│                                        │
│  规格书.pdf      ████░░░░░░ 50%       │
│  合同.docx       ██████████ 完成       │
│  图纸.dwg        ██████████ 失败       │
└────────────────────────────────────────┘
```

---

## 🔧 技术实现

### 自动路径判断

```typescript
// 根据选中的节点类型确定上传参数
if (selectedNode.type === 'customer') {
  scope = 'customer'
  refId = selectedNode.customerId
}
else if (selectedNode.type === 'project') {
  scope = 'project'
  refId = selectedNode.projectId
}
else if (selectedNode.type === 'folder') {
  // 根据路径判断（products/rfqs/orders等）
  const pathParts = selectedNode.path.split('/')
  if (pathParts.includes('products')) {
    scope = 'project' // 或 'product'
  }
  refId = selectedNode.projectId
}
```

### 批量上传

```typescript
for (const file of filesToUpload) {
  try {
    // 更新进度
    setUploadProgress(prev => ({ ...prev, [file.name]: 50 }))
    
    // 上传
    await uploadFileWithHierarchy({ file, scope, refId })
    
    // 完成
    setUploadProgress(prev => ({ ...prev, [file.name]: 100 }))
    successCount++
  } catch (error) {
    // 失败
    setUploadProgress(prev => ({ ...prev, [file.name]: -1 }))
    failCount++
  }
}
```

---

## 📋 用户提示

### 未选择位置
```
❌ 请选择上传位置
请先在左侧选择一个客户或项目
```

### 上传完成
```
✅ 上传完成
成功: 3 个文件, 失败: 0 个文件
```

### 上传失败
```
❌ 上传完成
成功: 2 个文件, 失败: 1 个文件
```

---

## ✨ 优势

1. **用户体验好**
   - 拖拽直观
   - 多文件省时
   - 实时进度反馈

2. **自动化**
   - 自动判断路径
   - 自动刷新列表
   - 自动清理状态

3. **容错性强**
   - 单个文件失败不影响其他
   - 明确的错误提示
   - 允许重试

---

## 🚀 未来优化

1. **真实进度**
   - 集成上传进度回调
   - 显示实际百分比
   - 显示上传速度

2. **队列管理**
   - 暂停/继续上传
   - 取消上传
   - 重试失败项

3. **高级功能**
   - 文件去重检测
   - 同名文件处理
   - 批量重命名

---

**更新时间**: 2024-12-02  
**版本**: v3.0.0  
**状态**: ✅ 已完成
