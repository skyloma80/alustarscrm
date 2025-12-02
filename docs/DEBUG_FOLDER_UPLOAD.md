# 文件夹上传路径调试指南

## 🔍 已添加的调试日志

我已经在关键位置添加了详细的调试日志，帮助定位问题：

---

## 📍 调试日志位置

### 1. **前端上传调用** (`files-content-new.tsx`)

```
📤 开始上传文件
  node: { ... }
  path: ...
  fileCount: ...

📁 文件夹节点上传:
  folder=rfqs
  scope=project
  category=rfqs  ← 检查这个值
  refId=xxx
  path=...

🚀 调用上传 API:
  scope=project
  refId=xxx
  category=rfqs  ← 检查这个值
  fileName=...
```

### 2. **路径生成函数** (`file-paths.ts`)

```
🔧 generateFilePath 调用参数:
  customerName: "American Import Solutions LLC"
  projectName: "Consumer Electronics Export Project"
  scope: "project"
  category: "rfqs"  ← 检查这个值
  refName: null
  fileName: "spec.pdf"

🔧 project scope 处理:
  category="rfqs"
  是否添加子目录: true

✅ 添加子目录: rfqs

🎯 最终生成的路径: American Import Solutions LLC/Consumer Electronics Export Project/rfqs/spec.pdf

📂 路径组成部分: ["American Import Solutions LLC", "Consumer Electronics Export Project", "rfqs", "spec.pdf"]
```

---

## 🧪 测试步骤

### 第 1 步：刷新页面

```bash
# 按 Ctrl+F5 强制刷新
# 或 Ctrl+Shift+R
```

### 第 2 步：打开浏览器控制台

```bash
# Chrome/Edge: F12 或 Ctrl+Shift+I
# 切换到 "Console" 标签
```

### 第 3 步：执行上传操作

```
1. 点击左侧树形导航
   ▼ American Import Solutions LLC
     ▼ Consumer Electronics Export Project
       📁 rfqs  ← 点击选择这个文件夹

2. 拖拽一个文件到上传区域
   例如: test.pdf

3. 观察控制台输出
```

### 第 4 步：检查日志输出

在控制台中查找以下关键信息：

---

## ✅ 正常情况的日志

```javascript
// 1. 前端设置 category
📁 文件夹节点上传: folder=rfqs, scope=project, category=rfqs, refId=xxx, path=...
🚀 调用上传 API: scope=project, refId=xxx, category=rfqs, fileName=test.pdf

// 2. API 收到参数
📁 Generated hierarchical path: American Import Solutions LLC/.../rfqs/test.pdf

// 3. 路径生成
🔧 generateFilePath 调用参数:
  scope: "project"
  category: "rfqs"  ← 应该是 "rfqs"

🔧 project scope 处理: category="rfqs", 是否添加子目录: true
✅ 添加子目录: rfqs

🎯 最终生成的路径: .../Consumer Electronics Export Project/rfqs/test.pdf
📂 路径组成部分: [..., "rfqs", "test.pdf"]

// 4. 上传成功
✅ File uploaded successfully: .../rfqs/test.pdf
```

---

## ❌ 问题情况的日志

### 情况 A：category 未传递

```javascript
// 前端
🚀 调用上传 API: scope=project, refId=xxx, category=general, fileName=test.pdf
                                              ↑ 错误：应该是 "rfqs"

// 路径生成
🔧 generateFilePath 调用参数:
  category: "general"  ← 错误！应该是 "rfqs"

🔧 project scope 处理: category="general", 是否添加子目录: false
⚠️ 不添加子目录 (category="general")

🎯 最终生成的路径: .../Consumer Electronics Export Project/test.pdf
                                                        ↑ 缺少 rfqs/
```

**原因**：前端未正确设置 category

---

### 情况 B：category 变成了 undefined

```javascript
// 前端正确
🚀 调用上传 API: scope=project, refId=xxx, category=rfqs, fileName=test.pdf

// 但路径生成时丢失
🔧 generateFilePath 调用参数:
  category: undefined  ← 错误！参数丢失

🔧 project scope 处理: category="undefined", 是否添加子目录: false
⚠️ 不添加子目录
```

**原因**：参数传递过程中丢失

---

### 情况 C：类型判断错误

```javascript
🔧 project scope 处理: category="rfqs", 是否添加子目录: false
⚠️ 不添加子目录 (category="rfqs")
                              ↑ category 正确但判断失败
```

**原因**：类型或比较逻辑问题

---

## 📊 问题诊断表

| 日志位置 | 检查项 | 正常值 | 异常值 |
|---------|--------|--------|--------|
| **前端调用** | `category` | `"rfqs"` | `"general"` / `undefined` |
| **API 接收** | `category` | `"rfqs"` | `"general"` / `undefined` |
| **路径生成输入** | `category` | `"rfqs"` | `"general"` / `undefined` |
| **switch 分支** | 进入的分支 | `case 'project'` | 其他 |
| **子目录判断** | `是否添加子目录` | `true` | `false` |
| **最终路径** | 包含 `rfqs/` | ✅ | ❌ |

---

## 🔧 根据日志定位问题

### 如果前端 category 就是错误的

**日志显示**：
```
🚀 调用上传 API: category=general  ← 这里就错了
```

**问题位置**：`app/files/_components/files-content-new.tsx`

**检查**：
```typescript
if (selectedNode.type === 'folder') {
  const folderName = selectedNode.name.toLowerCase()
  
  if (folderName === 'rfqs') {
    category = 'rfqs'  // ← 这里是否执行？
  }
}
```

**可能原因**：
- `selectedNode.name` 不是 "rfqs"
- `folderName` 转小写后不匹配
- if 条件未进入

---

### 如果前端正确但 API 收到错误

**日志显示**：
```
// 前端
🚀 调用上传 API: category=rfqs  ✅

// API
🔧 generateFilePath 调用参数: category=general  ❌
```

**问题位置**：API 路由或参数传递

**检查**：
- 查看网络请求（Network 标签）
- 确认 category 是否在请求体中

---

### 如果参数正确但路径生成错误

**日志显示**：
```
🔧 generateFilePath 调用参数: category="rfqs"  ✅

🔧 project scope 处理: category="rfqs", 是否添加子目录: false  ❌
```

**问题位置**：`lib/utils/file-paths.ts` 判断逻辑

**检查**：
```typescript
if (category && category !== 'general') {
  // ← 这个条件是否通过？
}
```

---

## 📋 请提供的信息

执行上传后，请复制控制台中的完整日志，特别是：

1. **前端调用日志**
```
📁 文件夹节点上传: ...
🚀 调用上传 API: ...
```

2. **路径生成日志**
```
🔧 generateFilePath 调用参数: ...
🔧 project scope 处理: ...
🎯 最终生成的路径: ...
```

3. **错误信息（如果有）**

4. **实际上传的文件路径**
   - 在文件列表中看到的路径
   - 或在 Supabase Storage 中看到的路径

---

## 🎯 快速测试命令

在控制台中执行，查看当前选中的节点信息：

```javascript
// 获取当前页面状态（在上传前执行）
console.log('当前选中节点:', window.__selectedNode)
```

---

## 📞 需要的额外信息

如果日志正常但文件还是在根目录：

1. **Supabase Storage 实际路径**
   - 登录 Supabase Dashboard
   - Storage > documents
   - 查看文件实际存储位置

2. **数据库中的路径**
   - 打开 `files` 表
   - 查看最新记录的 `path` 字段

3. **网络请求**
   - Network 标签
   - 找到 upload 请求
   - 查看 Request Payload

---

**请刷新页面后重新测试，并提供控制台的完整日志输出！**
