# RFQ 文件选择功能 - 从网盘选择

## 🎯 需求变更

### 旧方案（已移除）
- ❌ RFQ 创建时直接上传文件
- ❌ 文件零散存储在 `rfq_attachments/` 目录
- ❌ 无法复用已上传的文件
- ❌ 文件管理混乱

### 新方案（已实现）
- ✅ RFQ 创建时从网盘选择文件
- ✅ 文件必须事先上传到网盘
- ✅ 所有文件从 `files` 表中选择
- ✅ 文件按层次化结构组织
- ✅ 可复用已上传的文件

---

## 💻 实现细节

### 1. 创建文件选择器组件

**文件**: `components/files/file-picker-dialog.tsx`

**功能**:
- ✅ 从 `files` 表查询所有文件
- ✅ 支持搜索（文件名、路径）
- ✅ 支持按范围过滤（project, product, rfq, order 等）
- ✅ 支持按文档类型过滤（specification, quotation, pi, po 等）
- ✅ 支持多选和单选模式
- ✅ 显示文件路径层次结构
- ✅ 显示文件图标和大小

**界面**:
```
┌─────────────────────────────────────┐
│ 从网盘选择文件                        │
├─────────────────────────────────────┤
│ [搜索框] [范围筛选] [类型筛选]        │
├─────────────────────────────────────┤
│ □ 📄 specification.pdf              │
│   华为 / 5G项目 • 1.2 MB            │
│                                     │
│ □ 📸 product_photo.jpg              │
│   华为 / 5G项目 • 856 KB            │
│                                     │
│ ☑ 📑 quotation.pdf                  │
│   华为 / 5G项目 • 2.5 MB            │
├─────────────────────────────────────┤
│ 已选择 1 个文件                      │
│ [取消]  [确认选择 (1)]               │
└─────────────────────────────────────┘
```

### 2. 修改 RFQ 创建页面

**文件**: `app/rfqs/new/page.tsx`

**移除的功能**:
- ❌ `handleFileUpload` 函数（直接上传）
- ❌ `uploading` 状态
- ❌ 文件上传 UI（拖拽区域）

**新增的功能**:
- ✅ `handleSelectFilesFromDisk` 函数（从网盘选择）
- ✅ `filePickerOpen` 状态（控制对话框）
- ✅ `FilePickerDialog` 组件
- ✅ "从网盘选择文件" 按钮

**代码变更**:
```typescript
// ❌ 旧代码（已移除）
const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
  // ... 上传逻辑
}

// ✅ 新代码
const handleSelectFilesFromDisk = (files: Array<{...}>) => {
  setUploadedFiles(prev => [...prev, ...files])
  toast({
    title: '文件已添加',
    description: `已从网盘添加 ${files.length} 个文件`,
  })
}
```

**UI 变更**:
```tsx
{/* ❌ 旧 UI（已移除）*/}
<div className="border-2 border-dashed rounded-lg p-6">
  <Upload />
  <label htmlFor="file-upload">
    <input type="file" onChange={handleFileUpload} />
  </label>
</div>

{/* ✅ 新 UI */}
<Button onClick={() => setFilePickerOpen(true)}>
  <Upload className="h-4 w-4 mr-2" />
  从网盘选择文件
</Button>

<FilePickerDialog
  open={filePickerOpen}
  onOpenChange={setFilePickerOpen}
  onSelect={handleSelectFilesFromDisk}
  projectId={selectedProjectId}
/>
```

---

## 🔄 用户工作流程

### 完整流程

```
1️⃣ 用户先在网盘上传文件
   ↓
   网盘 (/files) → 上传文件 → 自动分类存储
   路径: 华为/5G项目/products/天线/spec.pdf
   ↓
2️⃣ 创建 RFQ
   ↓
   RFQ 创建页面 → 选择项目 → 添加产品
   ↓
3️⃣ 附加文件
   ↓
   点击 "从网盘选择文件"
   ↓
   文件选择器对话框打开
   ↓
   筛选、搜索、选择文件
   ↓
   确认选择
   ↓
4️⃣ 创建 RFQ
   ↓
   所有选中的文件作为附件关联到 RFQ
```

### 具体示例

**场景**: 为华为5G项目创建 RFQ

1. **准备文件（网盘）**
   ```
   访问: /files
   上传: specification.pdf
   路径: 华为/5G项目/products/基站天线/specification.pdf
   ```

2. **创建 RFQ**
   ```
   访问: /rfqs/new
   选择项目: 华为5G项目
   添加产品: 基站天线
   ```

3. **附加文件**
   ```
   点击: "从网盘选择文件"
   搜索: specification
   筛选: 范围=产品, 类型=规格书
   选择: ☑ specification.pdf
   确认: [确认选择 (1)]
   ```

4. **完成**
   ```
   RFQ 附件: specification.pdf (已关联)
   提交创建
   ```

---

## ✨ 优势

### 1. **文件复用**
- 同一个文件可以被多个 RFQ 引用
- 避免重复上传相同文件
- 节省存储空间

### 2. **统一管理**
- 所有文件在网盘统一管理
- 层次化组织，易于查找
- 支持批量操作

### 3. **更好的组织**
- 文件按业务对象分类
- 清晰的路径结构
- 支持标签和元数据

### 4. **权限控制**
- 基于 `files` 表的 RLS 策略
- 细粒度的访问控制
- 按项目、客户分配权限

### 5. **更好的用户体验**
- 可以预览已上传的文件
- 支持搜索和筛选
- 多选功能
- 显示文件详细信息

---

## 📊 数据流

### 文件上传到网盘

```
用户 → 网盘页面 (/files)
  ↓
点击上传 → 选择文件
  ↓
uploadFileWithHierarchy()
  ↓
生成路径: 华为/5G项目/products/天线/spec.pdf
  ↓
上传到 Supabase Storage (documents bucket)
  ↓
保存到 files 表
  {
    id: "file_123",
    name: "spec.pdf",
    path: "华为/5G项目/products/天线/spec.pdf",
    scope: "product",
    ref_id: "product_456",
    document_type: "specification"
  }
```

### RFQ 选择文件

```
用户 → RFQ 创建页面
  ↓
点击 "从网盘选择文件"
  ↓
FilePickerDialog 打开
  ↓
查询 files 表 (WHERE scope IN (...))
  ↓
显示文件列表
  ↓
用户选择文件 → 点击确认
  ↓
handleSelectFilesFromDisk(selectedFiles)
  ↓
添加到 uploadedFiles 状态
  ↓
创建 RFQ 时保存文件关联
```

---

## 🔧 技术实现

### FilePickerDialog 组件

```typescript
interface FilePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (files: FileItem[]) => void
  projectId?: string        // 可选：优先显示该项目的文件
  multiple?: boolean        // 是否多选
  title?: string           // 对话框标题
  description?: string     // 对话框描述
}
```

**核心功能**:
```typescript
// 加载文件
const { data: files } = await supabase
  .from('files')
  .select('*')
  .eq('ref_id', projectId)  // 如果指定项目
  .order('created_at', { ascending: false })

// 搜索过滤
filtered = files.filter(file =>
  file.name.toLowerCase().includes(query) ||
  file.path.toLowerCase().includes(query)
)

// 范围过滤
filtered = filtered.filter(file => file.scope === scopeFilter)

// 选择文件
const toggleFileSelection = (fileId: string) => {
  if (multiple) {
    // 多选模式
    selectedIds.has(fileId) 
      ? selectedIds.delete(fileId)
      : selectedIds.add(fileId)
  } else {
    // 单选模式
    selectedIds.clear()
    selectedIds.add(fileId)
  }
}
```

---

## 🚀 后续优化

### 1. 快速上传入口

在文件选择器中添加"快速上传"按钮：
```tsx
<FilePickerDialog>
  {/* 现有列表 */}
  
  <Button onClick={openQuickUpload}>
    <Plus /> 快速上传新文件
  </Button>
</FilePickerDialog>
```

### 2. 文件预览

点击文件显示预览：
```tsx
<FilePreviewDialog
  file={selectedFile}
  open={previewOpen}
/>
```

### 3. 批量操作

选择多个文件后的批量操作：
- 批量下载
- 批量移动
- 批量标签

### 4. 最近使用

显示最近使用的文件：
```tsx
<Tabs>
  <TabsList>
    <TabsTrigger>所有文件</TabsTrigger>
    <TabsTrigger>最近使用</TabsTrigger>
  </TabsList>
</Tabs>
```

---

## 📋 迁移指南

### 已有 RFQ 的文件处理

如果系统中已有使用旧方式上传的 RFQ 文件：

1. **迁移脚本**（可选）:
```sql
-- 将旧的 rfq_attachments 文件导入到 files 表
INSERT INTO files (name, path, size, type, scope, ref_id, document_type, uploaded_by)
SELECT 
  name,
  path,
  metadata->>'size',
  metadata->>'mimetype',
  'rfq',
  -- 从路径解析 ref_id
  split_part(path, '/', 2),
  'general',
  -- 需要映射到实际用户
  auth.uid()
FROM storage.objects
WHERE bucket_id = 'documents'
  AND path LIKE 'rfq_attachments/%';
```

2. **保持兼容**:
```typescript
// RFQ 详情页面同时支持新旧两种方式
const files = [
  ...newFiles,  // 从 files 表
  ...legacyFiles // 从 storage.objects
]
```

---

## 🔗 相关文档

- [FILE_HIERARCHY_DESIGN.md](./FILE_HIERARCHY_DESIGN.md) - 层次化设计
- [FILE_HIERARCHY_USAGE.md](./FILE_HIERARCHY_USAGE.md) - 使用指南
- [FILE_STORAGE_GUIDE.md](./FILE_STORAGE_GUIDE.md) - 存储系统

---

**更新时间**: 2024-12-02  
**版本**: v1.0.0  
**状态**: ✅ 已实现
