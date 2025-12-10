# 文件自动重命名功能使用指南

## 📋 功能说明

当上传文件遇到重名且当前用户没有覆盖权限时，系统可以自动重命名文件，避免冲突。

### 重命名格式

```
原文件名_时间戳_用户名.扩展名
```

**示例**：
- `contract.pdf` → `contract_20251210_115300_张三.pdf`
- `customer-list.xlsx` → `customer-list_20251210_120530_李四.xlsx`
- `report` → `report_20251210_131245_王五`

### 格式说明

| 部分 | 格式 | 说明 |
|------|------|------|
| 时间戳 | `YYYYMMDD_HHMMSS` | 精确到秒，避免同一秒内冲突 |
| 用户名 | 中文/字母/数字 | 优先使用 `full_name`，回退到 `email` 前缀 |
| 特殊字符 | 自动转为 `_` | 移除文件系统不支持的字符 |

## 🚀 使用方法

### 方法1：使用 uploadFileWithCheck（推荐）

```typescript
import { uploadFileWithCheck } from '@/lib/supabase/storage-upload-with-check'

// 自动重命名模式
const result = await uploadFileWithCheck(
  'customers/华为/contracts/contract.pdf',
  file,
  {
    autoRename: true  // ⭐ 开启自动重命名
  }
)

if (result.success) {
  console.log('上传成功:', result.path)
  
  if (result.warning) {
    // 显示重命名提示
    toast.warning(result.warning)
    // "文件已重命名为: contract_20251210_115300_张三.pdf"
  }
} else {
  console.error('上传失败:', result.error)
}
```

### 方法2：手动生成唯一文件名

```typescript
import { generateUniqueFileName } from '@/lib/supabase/storage-upload-with-check'

// 生成唯一文件名
const newFileName = generateUniqueFileName('contract.pdf', '张三')
console.log(newFileName)
// 输出: contract_20251210_115300_张三.pdf

// 不传用户名（使用时间戳）
const simpleFileName = generateUniqueFileName('contract.pdf')
console.log(simpleFileName)
// 输出: contract_20251210_115300.pdf
```

### 方法3：在文件上传组件中集成

```tsx
// components/files/file-upload-dialog.tsx

import { uploadFileWithCheck } from '@/lib/supabase/storage-upload-with-check'
import { useState } from 'react'
import { toast } from 'sonner'

export function FileUploadDialog() {
  const [autoRename, setAutoRename] = useState(true)
  
  const handleUpload = async (file: File, path: string) => {
    try {
      const result = await uploadFileWithCheck(path, file, {
        autoRename: autoRename  // 从UI开关控制
      })
      
      if (result.success) {
        toast.success('上传成功！')
        
        if (result.warning) {
          // 显示重命名提示
          toast.info(result.warning, {
            duration: 5000
          })
        }
      } else {
        toast.error(result.error || '上传失败')
      }
    } catch (error) {
      toast.error('上传异常')
    }
  }
  
  return (
    <div>
      {/* 文件选择器 */}
      <input type="file" onChange={...} />
      
      {/* 自动重命名开关 */}
      <label>
        <input 
          type="checkbox" 
          checked={autoRename}
          onChange={(e) => setAutoRename(e.target.checked)}
        />
        遇到重名自动重命名
      </label>
      
      <button onClick={() => handleUpload(...)}>
        上传
      </button>
    </div>
  )
}
```

## 📊 使用场景

### 场景1：团队协作上传

**问题**：
- 用户A上传了 `project-plan.docx`
- 用户B也想上传同名文件
- 用户B无法覆盖用户A的文件

**解决**：
```typescript
// 开启自动重命名
await uploadFileWithCheck(path, file, { autoRename: true })

// 结果：
// - 用户A: project-plan.docx
// - 用户B: project-plan_20251210_115300_王五.docx
```

### 场景2：批量上传

```typescript
import { uploadMultipleFiles } from '@/lib/supabase/storage-upload-with-check'

const files = [
  { path: 'docs/file1.pdf', file: file1 },
  { path: 'docs/file2.pdf', file: file2 },
  { path: 'docs/file3.pdf', file: file3 }
]

const { success, failed, results } = await uploadMultipleFiles(files, {
  autoRename: true  // 所有冲突文件自动重命名
})

console.log(`成功: ${success}，失败: ${failed}`)

results.forEach((result, index) => {
  if (result.warning) {
    console.log(`文件${index + 1}: ${result.warning}`)
  }
})
```

### 场景3：版本管理

```typescript
// 手动创建带版本的文件名
import { generateUniqueFileName } from '@/lib/supabase/storage-upload-with-check'

const originalFile = 'design-v1.psd'
const versionedFile = generateUniqueFileName(originalFile, '设计师-张三')

console.log(versionedFile)
// 输出: design-v1_20251210_115300_设计师_张三.psd

// 每次更新都会生成新版本
// - design-v1_20251210_115300_设计师_张三.psd
// - design-v1_20251210_153022_设计师_张三.psd
// - design-v1_20251211_091500_设计师_张三.psd
```

## 🎯 最佳实践

### 1. 默认开启自动重命名

```typescript
// 推荐：默认开启，避免冲突错误
const defaultOptions = {
  autoRename: true
}

// 上传时使用默认配置
await uploadFileWithCheck(path, file, defaultOptions)
```

### 2. 给用户选择权

```tsx
// 在UI中提供开关
<Checkbox
  checked={autoRename}
  onChange={setAutoRename}
  label="遇到重名自动重命名（推荐）"
  description="添加时间戳和用户名后缀"
/>
```

### 3. 显示清晰的提示

```typescript
const result = await uploadFileWithCheck(path, file, { autoRename: true })

if (result.warning) {
  // 使用信息级别的提示，而非警告
  toast.info(result.warning, {
    icon: '✅',
    description: '文件已成功上传'
  })
}
```

### 4. 保持原始文件名可搜索

```typescript
// 虽然文件名变了，但原始名称仍可搜索
// 文件存储路径: contract_20251210_115300_张三.pdf
// 文件显示名: contract.pdf (从 files 表的 original_name 获取)

// 在文件列表中显示原始名称
<TableCell>{file.original_name}</TableCell>  // contract.pdf

// 悬停提示显示实际存储名
<Tooltip content={file.storage_name}>
  {file.original_name}
</Tooltip>
```

## ⚙️ 配置选项

### uploadFileWithCheck 参数

```typescript
interface UploadOptions {
  upsert?: boolean        // 是否覆盖（需要有权限）
  autoRename?: boolean    // 自动重命名（推荐）
  skipCheck?: boolean     // 跳过冲突检查（不推荐）
}

// 示例
await uploadFileWithCheck(path, file, {
  upsert: false,        // 不覆盖
  autoRename: true,     // 冲突时自动重命名
  skipCheck: false      // 进行冲突检查
})
```

## 🔍 获取用户名的逻辑

```typescript
// 1. 优先从 profiles 表获取 full_name
const { data: profile } = await supabase
  .from('profiles')
  .select('full_name')
  .eq('id', user.id)
  .single()

if (profile?.full_name) {
  userName = profile.full_name  // ✅ 张三
}

// 2. 回退到 email 前缀
else {
  userName = user.email?.split('@')[0] || 'user'
  // zhangsan@example.com → zhangsan
}

// 3. 清理特殊字符
const safeUserName = userName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')
// "Zhang San" → "Zhang_San"
// "张三-设计师" → "张三_设计师"
```

## 📝 常见问题

### Q1: 重命名后文件名太长怎么办？

**A**: 可以在显示时截断，但保留完整路径用于下载：

```tsx
const displayName = file.name.length > 50
  ? file.name.substring(0, 47) + '...'
  : file.name

<TableCell title={file.name}>{displayName}</TableCell>
```

### Q2: 如何防止同一用户在同一秒上传多个文件？

**A**: 时间戳已精确到秒，极少冲突。如需更高精度：

```typescript
// 添加毫秒
const timestamp = new Date().toISOString().replace(/[-:.]/g, '').slice(0, -1)
// 20251210115300123

// 或添加随机数
const random = Math.random().toString(36).substring(2, 6)
const fileName = `${name}_${timestamp}_${random}_${userName}${ext}`
```

### Q3: 用户名包含特殊字符怎么办？

**A**: 已自动处理，替换为下划线：

```typescript
"O'Neil" → "O_Neil"
"李四/设计" → "李四_设计"
"user@domain" → "user_domain"
```

### Q4: 如何批量重命名已存在的文件？

**A**: 需要手动操作或编写脚本：

```typescript
// 批量重命名脚本示例
async function renameFiles() {
  const { data: files } = await supabase.storage
    .from('documents')
    .list('old-folder')
  
  for (const file of files) {
    const newName = generateUniqueFileName(file.name, 'migration')
    await supabase.storage
      .from('documents')
      .move(`old-folder/${file.name}`, `new-folder/${newName}`)
  }
}
```

## 📁 相关文件

- `lib/supabase/storage-upload-with-check.ts` - 上传工具函数
- `docs/STORAGE_PERMISSIONS_GUIDE.md` - 权限指南
- `docs/STORAGE_AUTO_RENAME_USAGE.md` - 本文档

## 🎉 总结

**自动重命名功能的优势**：

1. ✅ **避免冲突**：自动处理重名问题
2. ✅ **可追溯**：文件名包含上传者和时间
3. ✅ **安全**：不会覆盖他人文件
4. ✅ **灵活**：支持手动和自动两种模式
5. ✅ **友好**：清晰的提示和反馈

**推荐使用**：在所有文件上传场景中默认开启 `autoRename: true`！
