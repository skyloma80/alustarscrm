# ⚡ 快速参考

## 🎯 5分钟快速上手

```bash
# 1. 克隆项目
git clone <repo-url>
cd filetest

# 2. 安装依赖
npm install

# 3. 配置环境变量
echo "NEXT_PUBLIC_SUPABASE_URL=your-url" > .env.local
echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key" >> .env.local

# 4. 运行
npm run dev
```

## 📁 项目结构

```
filetest/
├── app/
│   └── page.tsx              # 主页
├── components/
│   ├── file-upload.tsx       # ⭐ 上传组件
│   ├── file-list.tsx         # ⭐ 列表组件
│   └── ui/                   # shadcn/ui 组件
├── lib/
│   ├── supabase.ts           # ⭐ Supabase 配置
│   └── utils.ts              # 工具函数
├── INTEGRATION.md            # 📚 集成指南
├── DEVELOPMENT.md            # 🛠️ 开发文档
└── README.md                 # 📖 项目说明
```

## 🔑 核心代码片段

### Base64 编码/解码

```typescript
// 编码
const encode = (str: string) => 
  btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')

// 解码
const decode = (str: string) => {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '==='.slice((base64.length + 3) % 4)
  return decodeURIComponent(escape(atob(padded)))
}
```

### 递归加载文件

```typescript
const loadAllFiles = async (path = '', allFiles = []) => {
  const { data } = await supabase.storage.from('uploads').list(path)
  
  for (const item of data) {
    const itemPath = path ? `${path}/${item.name}` : item.name
    
    if (item.id === null) {
      // 文件夹 -> 递归
      await loadAllFiles(itemPath, allFiles)
    } else {
      // 文件 -> 添加
      allFiles.push({ ...item, name: itemPath })
    }
  }
  
  return allFiles
}
```

### 拖拽上传

```typescript
const handleDrop = async (e: DragEvent) => {
  const items = e.dataTransfer.items
  const files: File[] = []
  const promises: Promise[] = []
  
  for (let i = 0; i < items.length; i++) {
    const entry = items[i].webkitGetAsEntry()
    promises.push(traverseFileTree(entry, '', files))
  }
  
  await Promise.all(promises)
  // files 现在包含所有文件
}
```

## 🎨 样式定制

```typescript
// 修改文件图标颜色
const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()
  
  const colorMap = {
    'pdf': 'text-red-600',
    'xlsx': 'text-green-600',
    'png': 'text-purple-600'
  }
  
  return colorMap[ext] || 'text-gray-400'
}
```

## 🐛 常见问题速查

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| 中文乱码 | 未解码 | 使用 `decodeFileName()` |
| 文件夹不显示 | 未递归加载 | 使用 `loadAllFiles()` |
| 拖拽无效 | 未处理异步 | 使用 `Promise.all()` |
| 图片不显示 | Bucket非public | 设置为 public 或配置 RLS |

## 📊 支持的文件类型

| 类型 | 扩展名 | 预览 |
|------|--------|------|
| 图片 | png, jpg, jpeg, gif, svg, webp | ✅ |
| 文档 | pdf | ✅ |
| Office | xlsx, docx, pptx | ❌ |
| 代码 | js, ts, py, java | ❌ |
| 其他 | * | ❌ |

## ⚙️ 环境变量

```env
# 必需
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx

# 可选
STORAGE_BUCKET=uploads              # 默认: uploads
MAX_FILE_SIZE=52428800             # 默认: 50MB
AUTO_REFRESH_INTERVAL=5000         # 默认: 5秒
```

## 📞 获取帮助

- 📖 [完整文档](./README.md)
- 🛠️ [开发指南](./DEVELOPMENT.md)
- 📦 [集成指南](./INTEGRATION.md)
- 🐛 [提交Issue](https://github.com/your-repo/issues)

## 🚀 部署

```bash
# Vercel
vercel

# Netlify
netlify deploy

# Docker
docker build -t filemanager .
docker run -p 3000:3000 filemanager
```

## 📝 License

MIT License - 自由使用和修改
