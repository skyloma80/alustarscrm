# 📦 集成指南

本文档帮助你将 Supabase 文件管理系统集成到你的项目中。

## 🚀 快速集成（5分钟）

### 步骤 1：安装依赖

```bash
npm install @supabase/supabase-js lucide-react
# 如果使用 shadcn/ui
npx shadcn@latest init
npx shadcn@latest add button card toast progress
```

### 步骤 2：复制核心文件

从本项目复制以下文件到你的项目：

```
你的项目/
├── components/
│   ├── file-upload.tsx      # 文件上传组件
│   ├── file-list.tsx        # 文件列表组件
│   └── ui/                  # shadcn/ui 组件（如果需要）
├── lib/
│   ├── supabase.ts          # Supabase 配置
│   └── utils.ts             # 工具函数
```

### 步骤 3：配置 Supabase

1. **创建 `.env.local`**：
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

2. **在 Supabase Dashboard 创建 Storage Bucket**：
   - 进入 Storage 页面
   - 创建新 bucket，命名为 `uploads`
   - 设置为 Public 或配置 RLS 策略

### 步骤 4：使用组件

```tsx
// app/files/page.tsx
import { FileUpload } from '@/components/file-upload'
import { FileList } from '@/components/file-list'

export default function FilesPage() {
  return (
    <div className="container mx-auto py-8 space-y-8">
      <FileUpload onUploadSuccess={() => {
        // 上传成功回调
        console.log('文件上传成功！')
      }} />
      <FileList />
    </div>
  )
}
```

## 🔧 自定义配置

### 修改 Storage Bucket 名称

编辑 `lib/supabase.ts`:

```typescript
export const STORAGE_BUCKET = 'your-custom-bucket-name'
```

### 自定义样式

所有组件使用 Tailwind CSS，你可以：

1. **修改颜色主题**：编辑 `tailwind.config.ts`
2. **覆盖组件样式**：使用 className prop
3. **自定义图标颜色**：修改 `file-list.tsx` 中的 `getFileIcon` 函数

### 添加更多文件类型

在 `file-list.tsx` 的 `getFileIcon` 函数中添加：

```typescript
const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  
  // 添加新的文件类型
  if (['your', 'extensions'].includes(ext)) {
    return { 
      Icon: YourIcon, 
      color: 'text-your-color', 
      bg: 'bg-your-bg-color' 
    }
  }
  
  // ... 其他类型
}
```

## 📚 组件 API

### FileUpload

**Props**:
```typescript
interface FileUploadProps {
  onUploadSuccess?: () => void  // 上传成功后的回调函数
}
```

**功能**:
- ✅ 拖拽上传（支持文件+文件夹）
- ✅ 点击选择（仅文件）
- ✅ 批量上传
- ✅ 进度显示
- ✅ 中文文件名支持
- ✅ 目标目录设置
- ✅ 覆盖同名文件选项

**使用示例**:
```tsx
<FileUpload 
  onUploadSuccess={() => {
    toast({
      title: "上传成功",
      description: "所有文件已上传完成"
    })
  }} 
/>
```

### FileList

**Props**:
```typescript
// 无需 props，组件自管理状态
```

**功能**:
- ✅ 网格视图（Windows 风格）
- ✅ 文件夹导航
- ✅ 面包屑导航
- ✅ 文件预览（图片、PDF）
- ✅ 文件下载（自动解码中文名）
- ✅ 文件删除
- ✅ 自动刷新（5秒间隔）
- ✅ 智能文件图标

**使用示例**:
```tsx
<FileList />
```

## 🎨 自定义文件预览

如果需要自定义预览行为：

```typescript
// 在 file-list.tsx 中修改 previewFileHandler 函数

const previewFileHandler = async (fileName: string, displayName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  
  // 添加你的自定义预览逻辑
  if (ext === 'your-ext') {
    // 自定义处理
    window.open(`/custom-preview?file=${fileName}`)
    return
  }
  
  // 默认预览逻辑
  // ...
}
```

## 🔒 安全配置

### Supabase RLS（行级安全）

如果需要权限控制，在 Supabase Dashboard 配置 RLS 策略：

```sql
-- 允许所有人读取
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'uploads' );

-- 只允许认证用户上传
CREATE POLICY "Authenticated upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'uploads' );

-- 只允许所有者删除
CREATE POLICY "Owner delete"
ON storage.objects FOR DELETE
TO authenticated
USING ( auth.uid() = owner );
```

然后在组件中添加认证检查：

```typescript
// lib/supabase.ts
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// 检查用户是否已登录
export const checkAuth = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}
```

## 🐛 常见问题

### 1. 中文文件名下载后乱码

**原因**：没有正确解码 Base64

**解决**：确保使用了 `extractOriginalName` 函数：
```typescript
const extractOriginalName = (storageName: string): string => {
  const fileName = storageName.split('/').pop() || storageName
  const parts = fileName.split('_')
  
  if (parts.length >= 3) {
    const ext = fileName.split('.').pop()
    const encodedPart = parts.slice(2).join('_').replace(`.${ext}`, '')
    const decodedName = decodeFileName(encodedPart)
    return ext ? `${decodedName}.${ext}` : decodedName
  }
  
  return storageName
}
```

### 2. 文件夹上传后找不到

**原因**：`loadAllFiles` 函数未递归加载

**解决**：确保使用递归加载逻辑（见 `file-list.tsx`）

### 3. 图片预览不显示

**原因**：Storage bucket 未设置为 public

**解决**：
1. 在 Supabase Dashboard 中设置 bucket 为 public
2. 或配置正确的 RLS 策略

### 4. 上传大文件失败

**原因**：Supabase 免费版有文件大小限制（50MB）

**解决**：
1. 升级 Supabase 计划
2. 或添加文件大小检查：
```typescript
const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

if (file.size > MAX_FILE_SIZE) {
  toast({
    title: "文件过大",
    description: `${file.name} 超过 50MB 限制`,
    variant: "destructive"
  })
  return
}
```

## 📞 技术支持

遇到问题？
1. 查看 [Supabase 文档](https://supabase.com/docs)
2. 检查浏览器控制台错误信息
3. 提交 GitHub Issue

## 🎯 下一步

- [ ] 添加用户认证
- [ ] 添加文件搜索功能
- [ ] 添加文件分享功能
- [ ] 添加文件版本控制
- [ ] 支持更多文件类型预览
