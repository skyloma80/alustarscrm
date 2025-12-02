# 📁 Supabase Storage 网盘使用指南

## 🎯 概述

Supabase Storage 完全可以作为企业网盘使用，本项目已经实现了完善的文件管理系统。

---

## 🗂️ 文件分类体系

### 三维分类架构

```
文件分类
├── 维度1: 范围 (scope) - 文件所属模块
│   ├── project         项目文档
│   ├── customer        客户文档
│   ├── supplier        供应商文档
│   ├── product         产品文档
│   ├── rfq             询价文档
│   ├── quotation       报价单
│   └── purchase_order  采购订单
│
├── 维度2: 文档类型 (document_type) - 文件用途
│   ├── general         通用文档
│   ├── specification   规格书
│   ├── quotation       报价单
│   ├── contract        合同
│   ├── invoice         发票
│   ├── certificate     证书
│   ├── drawing         图纸
│   ├── photo           照片
│   └── video           视频
│
└── 维度3: 标签 (tags) - 自定义属性（多标签）
    ├── urgent          紧急
    ├── confidential    机密
    ├── draft           草稿
    ├── final           最终版
    ├── 2024Q4          时间标签
    └── ...             自定义
```

---

## 💾 存储桶配置

### 已创建的存储桶

```sql
-- 1. documents (文档存储桶)
Bucket: documents
├── Size Limit: 50MB/file
├── Allowed Types: pdf, doc, docx, xls, xlsx, ppt, pptx, txt, csv
├── Access: Private (需要认证)
└── Path Structure: /{scope}/{ref_id}/{timestamp}-{filename}

-- 2. products (产品存储桶)
Bucket: products
├── Size Limit: 10MB/file
├── Allowed Types: images, pdf, dwg, step
├── Access: Public (图片可直接访问)
└── Path Structure: /products/{product_id}/{timestamp}-{filename}
```

### 建议新增存储桶

```sql
-- 3. avatars (头像)
CREATE STORAGE BUCKET avatars
  SIZE_LIMIT 2MB
  PUBLIC READ;

-- 4. shared (共享文件)
CREATE STORAGE BUCKET shared
  SIZE_LIMIT 100MB
  PUBLIC READ WITH LINK;

-- 5. archive (归档)
CREATE STORAGE BUCKET archive
  SIZE_LIMIT 500MB
  PRIVATE;
```

---

## 📊 数据库表结构

### files 表（完整字段）

```sql
CREATE TABLE files (
  -- 基本信息
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,                    -- 文件名
  path TEXT NOT NULL,                    -- 存储路径
  size INTEGER NOT NULL,                 -- 文件大小（字节）
  type TEXT NOT NULL,                    -- MIME类型
  
  -- 分类维度
  tags TEXT[] DEFAULT '{}',              -- 标签数组
  scope TEXT NOT NULL,                   -- 范围（必填）
  ref_id TEXT,                           -- 关联ID
  document_type TEXT DEFAULT 'general',  -- 文档类型
  
  -- 元数据
  analysis_metadata JSONB DEFAULT '{}', -- 文档分析结果
  uploaded_by UUID NOT NULL,            -- 上传者
  created_at TIMESTAMP DEFAULT NOW()    -- 上传时间
);

-- 索引
CREATE INDEX idx_files_scope_ref_id ON files(scope, ref_id);
CREATE INDEX idx_files_document_type ON files(document_type);
CREATE INDEX idx_files_created_at ON files(created_at DESC);
CREATE INDEX idx_files_analysis_metadata ON files USING GIN(analysis_metadata);
```

---

## 🔐 RLS 安全策略

### 当前策略

```sql
-- 1. 用户可以上传文件
CREATE POLICY "Users can upload files"
ON files FOR INSERT
WITH CHECK (
  auth.role() = 'authenticated' 
  AND uploaded_by = auth.uid()
);

-- 2. 用户可以查看有权限的文件
CREATE POLICY "Users can view accessible files"
ON files FOR SELECT
USING (
  auth.role() = 'authenticated' AND (
    -- 自己上传的文件
    uploaded_by = auth.uid()
    -- 或项目相关文件
    OR (scope = 'project' AND ref_id IN (
      SELECT id FROM projects
    ))
    -- 或客户相关文件
    OR (scope = 'customer' AND ref_id IN (
      SELECT id FROM customers
    ))
    -- 或供应商相关文件
    OR (scope = 'supplier' AND ref_id IN (
      SELECT id FROM suppliers
    ))
  )
);

-- 3. 用户可以删除自己的文件
CREATE POLICY "Users can delete own files"
ON files FOR DELETE
USING (
  auth.role() = 'authenticated' 
  AND uploaded_by = auth.uid()
);
```

---

## 🚀 使用示例

### 1. 基础文件上传

```typescript
import { createClient } from '@/lib/supabase/client'
import { sanitizeFileName } from '@/lib/supabase/storage'

async function uploadFile(
  file: File, 
  scope: string, 
  refId: string,
  documentType: string = 'general',
  tags: string[] = []
) {
  const supabase = createClient()
  
  // 1. 上传到 Storage
  const sanitizedName = sanitizeFileName(file.name)
  const filePath = `${scope}/${refId}/${Date.now()}-${sanitizedName}`
  
  const { error: storageError } = await supabase.storage
    .from('documents')
    .upload(filePath, file)
  
  if (storageError) throw storageError
  
  // 2. 记录到数据库
  const { data: user } = await supabase.auth.getUser()
  
  const { data, error } = await supabase
    .from('files')
    .insert({
      name: file.name,
      path: filePath,
      size: file.size,
      type: file.type,
      scope,
      ref_id: refId,
      document_type: documentType,
      tags,
      uploaded_by: user.user!.id
    })
    .select()
    .single()
  
  if (error) throw error
  return data
}

// 使用示例
await uploadFile(
  myFile, 
  'project', 
  'proj_123',
  'contract',
  ['urgent', '2024Q4', 'final']
)
```

### 2. 按分类查询文件

```typescript
// 查询项目的所有合同
async function getProjectContracts(projectId: string) {
  const supabase = createClient()
  
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .eq('scope', 'project')
    .eq('ref_id', projectId)
    .eq('document_type', 'contract')
    .order('created_at', { ascending: false })
  
  return data
}

// 查询带特定标签的文件
async function getFilesByTags(tags: string[]) {
  const supabase = createClient()
  
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .contains('tags', tags)
    .order('created_at', { ascending: false })
  
  return data
}

// 查询所有规格书
async function getAllSpecifications() {
  const supabase = createClient()
  
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .eq('document_type', 'specification')
    .order('created_at', { ascending: false })
  
  return data
}
```

### 3. 使用文件管理器组件

```typescript
import FileManager from '@/components/files/file-manager'

export default function MyFilesPage() {
  const [files, setFiles] = useState([])
  
  const handleDownload = async (file) => {
    const supabase = createClient()
    const { data } = await supabase.storage
      .from('documents')
      .createSignedUrl(file.path, 3600)
    
    if (data?.signedUrl) {
      window.open(data.signedUrl, '_blank')
    }
  }
  
  const handleDelete = async (file) => {
    if (!confirm('确定删除？')) return
    
    const supabase = createClient()
    
    // 删除存储文件
    await supabase.storage
      .from('documents')
      .remove([file.path])
    
    // 删除数据库记录
    await supabase
      .from('files')
      .delete()
      .eq('id', file.id)
    
    // 刷新列表
    loadFiles()
  }
  
  return (
    <FileManager
      files={files}
      onDownload={handleDownload}
      onDelete={handleDelete}
      viewMode="list"
    />
  )
}
```

---

## 📈 高级功能

### 1. 文档分析（AI）

```typescript
// 上传后自动分析文档内容
async function uploadWithAnalysis(file: File) {
  // 上传文件
  const fileRecord = await uploadFile(file, 'project', 'proj_123')
  
  // AI 分析文档
  const analysis = await analyzeDocument(fileRecord.path)
  
  // 更新元数据
  await supabase
    .from('files')
    .update({
      analysis_metadata: {
        analyzed: true,
        keywords: analysis.keywords,
        summary: analysis.summary,
        entities: analysis.entities,
        confidence: analysis.confidence
      }
    })
    .eq('id', fileRecord.id)
}
```

### 2. 版本管理

```typescript
// 文件版本控制
type FileVersion = {
  file_id: string
  version: number
  path: string
  created_at: string
  created_by: string
}

// 创建新版本
async function createVersion(fileId: string, newFile: File) {
  // 查询当前版本
  const { data: currentFile } = await supabase
    .from('files')
    .select('*')
    .eq('id', fileId)
    .single()
  
  // 上传新版本
  const versionPath = `${currentFile.path}_v${Date.now()}`
  await supabase.storage
    .from('documents')
    .upload(versionPath, newFile)
  
  // 记录版本
  await supabase
    .from('file_versions')
    .insert({
      file_id: fileId,
      version: currentFile.version + 1,
      path: versionPath
    })
}
```

### 3. 共享链接

```typescript
// 生成临时共享链接
async function createShareLink(fileId: string, expiresIn: number = 86400) {
  const { data: file } = await supabase
    .from('files')
    .select('path')
    .eq('id', fileId)
    .single()
  
  // 生成签名URL（默认24小时）
  const { data } = await supabase.storage
    .from('documents')
    .createSignedUrl(file.path, expiresIn)
  
  return data?.signedUrl
}
```

### 4. 批量操作

```typescript
// 批量下载
async function downloadMultiple(fileIds: string[]) {
  const zip = new JSZip()
  
  for (const id of fileIds) {
    const { data: file } = await supabase
      .from('files')
      .select('*')
      .eq('id', id)
      .single()
    
    const { data: blob } = await supabase.storage
      .from('documents')
      .download(file.path)
    
    zip.file(file.name, blob!)
  }
  
  const zipBlob = await zip.generateAsync({ type: 'blob' })
  saveAs(zipBlob, 'files.zip')
}

// 批量添加标签
async function addTagsToFiles(fileIds: string[], tags: string[]) {
  for (const id of fileIds) {
    const { data: file } = await supabase
      .from('files')
      .select('tags')
      .eq('id', id)
      .single()
    
    const newTags = [...new Set([...(file.tags || []), ...tags])]
    
    await supabase
      .from('files')
      .update({ tags: newTags })
      .eq('id', id)
  }
}
```

---

## 🎨 UI 组件

### 文件管理器特性

✅ **多维度筛选**
- 按范围筛选（项目、客户、供应商等）
- 按文档类型筛选（合同、规格书、图纸等）
- 按标签筛选（支持多选）
- 按关键词搜索

✅ **两种视图模式**
- 列表视图：详细信息展示
- 网格视图：卡片式展示

✅ **排序功能**
- 按名称排序
- 按日期排序
- 按大小排序

✅ **统计信息**
- 总文件数
- 总存储大小
- 标签数量
- 按类型分组统计

✅ **批量操作**
- 批量下载
- 批量删除
- 批量添加标签

---

## 💡 最佳实践

### 1. 文件命名规范

```
{日期}_{类型}_{项目简称}_{描述}.{扩展名}

示例：
- 20241202_合同_机械项目_正式版.pdf
- 20241202_规格书_铝材产品_V2.0.docx
- 20241202_图纸_齿轮设计_最终版.dwg
```

### 2. 标签使用建议

```typescript
// 时间标签
['2024Q1', '2024Q2', '2024Q3', '2024Q4', '2024-12']

// 状态标签
['draft', 'review', 'approved', 'final', 'archived']

// 优先级标签
['urgent', 'high', 'normal', 'low']

// 保密级别
['public', 'internal', 'confidential', 'secret']

// 业务标签
['contract', 'technical', 'financial', 'legal', 'quality']
```

### 3. 存储路径规范

```
documents/
├── project/
│   ├── {project_id}/
│   │   ├── {timestamp}-contract.pdf
│   │   ├── {timestamp}-specification.docx
│   │   └── {timestamp}-drawing.dwg
│   └── ...
├── customer/
│   ├── {customer_id}/
│   │   ├── {timestamp}-profile.pdf
│   │   └── {timestamp}-certificate.pdf
│   └── ...
└── supplier/
    └── {supplier_id}/
        └── ...
```

### 4. 性能优化

```typescript
// 1. 分页加载
async function loadFilesWithPagination(page: number, pageSize: number = 50) {
  const from = page * pageSize
  const to = from + pageSize - 1
  
  const { data, count } = await supabase
    .from('files')
    .select('*', { count: 'exact' })
    .range(from, to)
    .order('created_at', { ascending: false })
  
  return { files: data, total: count, hasMore: count! > to }
}

// 2. 缓存签名URL
const urlCache = new Map<string, { url: string, expiry: number }>()

async function getCachedSignedUrl(path: string) {
  const cached = urlCache.get(path)
  if (cached && cached.expiry > Date.now()) {
    return cached.url
  }
  
  const { data } = await supabase.storage
    .from('documents')
    .createSignedUrl(path, 3600)
  
  urlCache.set(path, {
    url: data!.signedUrl,
    expiry: Date.now() + 3500000 // 提前5分钟过期
  })
  
  return data!.signedUrl
}

// 3. 虚拟滚动（大列表）
import { useVirtualizer } from '@tanstack/react-virtual'

function VirtualFileList({ files }: { files: FileItem[] }) {
  const parentRef = useRef<HTMLDivElement>(null)
  
  const virtualizer = useVirtualizer({
    count: files.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 60,
  })
  
  return (
    <div ref={parentRef} style={{ height: '600px', overflow: 'auto' }}>
      <div style={{ height: `${virtualizer.getTotalSize()}px` }}>
        {virtualizer.getVirtualItems().map(virtualRow => (
          <div
            key={virtualRow.index}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: `${virtualRow.size}px`,
              transform: `translateY(${virtualRow.start}px)`,
            }}
          >
            <FileRow file={files[virtualRow.index]} />
          </div>
        ))}
      </div>
    </div>
  )
}
```

---

## 🔍 搜索优化

### 全文搜索（使用 PostgreSQL）

```sql
-- 1. 添加全文搜索列
ALTER TABLE files 
ADD COLUMN search_vector tsvector;

-- 2. 创建触发器自动更新
CREATE OR REPLACE FUNCTION files_search_trigger() 
RETURNS trigger AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('simple', coalesce(NEW.name, '')), 'A') ||
    setweight(to_tsvector('simple', array_to_string(NEW.tags, ' ')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW.document_type, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER files_search_update 
BEFORE INSERT OR UPDATE ON files
FOR EACH ROW EXECUTE FUNCTION files_search_trigger();

-- 3. 创建索引
CREATE INDEX files_search_idx ON files USING GIN(search_vector);

-- 4. 查询
SELECT * FROM files 
WHERE search_vector @@ to_tsquery('simple', 'contract & urgent')
ORDER BY ts_rank(search_vector, to_tsquery('simple', 'contract & urgent')) DESC;
```

---

## 📱 移动端支持

### 响应式文件管理器

```typescript
import { useMediaQuery } from '@/hooks/use-media-query'

export default function ResponsiveFileManager() {
  const isMobile = useMediaQuery('(max-width: 768px)')
  
  return (
    <FileManager
      files={files}
      viewMode={isMobile ? 'grid' : 'list'}
      onDownload={handleDownload}
      onDelete={handleDelete}
    />
  )
}
```

---

## 🎯 总结

### Supabase Storage 作为企业网盘的优势

✅ **完全可控** - 自托管，数据完全掌握  
✅ **安全可靠** - RLS 行级安全，细粒度权限控制  
✅ **性能优秀** - CDN 加速，全球分发  
✅ **成本低廉** - 按量付费，免费额度充足  
✅ **易于集成** - SDK 完善，开发简单  
✅ **功能丰富** - 支持图片转换、视频转码等  

### 当前项目已实现

✅ 三维分类体系（范围/类型/标签）  
✅ 完善的文件管理器组件  
✅ 多维度筛选和搜索  
✅ 列表/网格双视图  
✅ 文件上传/下载/删除  
✅ 权限控制和安全策略  
✅ 文件元数据管理  

### 可扩展功能

⭐ 文件版本控制  
⭐ 共享链接生成  
⭐ 文档预览（PDF/图片）  
⭐ 在线编辑（Office文档）  
⭐ AI文档分析  
⭐ 批量操作优化  
⭐ 回收站功能  
⭐ 文件归档  

---

**文档更新时间**: 2024-12-02  
**适用版本**: AlustarsCRM v0.1.0
