# 文件网格视图使用指南

## 📋 功能特点

### ✅ 已实现
- **网格布局**：4/6/8 列响应式网格（参考 filetest）
- **Base64 解码**：自动解码中文文件名和目录名
- **文件图标**：根据文件类型显示不同颜色和图标
- **悬停操作**：鼠标悬停显示下载和删除按钮
- **文件预览**：支持图片和 PDF 预览
- **面包屑导航**：类似 Windows 资源管理器的导航
- **文件夹浏览**：点击文件夹进入子目录

## 🎨 视觉效果

```
┌────────────────────────────────────────────────────────────┐
│ 文件列表                共 25 个文件    ● 自动刷新中  [刷新] │
├────────────────────────────────────────────────────────────┤
│ [🏠] [←]  根目录 > 阿里巴巴 > 2024项目 > orders         │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  📁         📁         📄         📊         🖼️         │
│  RFQ-001   PO-001    合同.pdf   报价.xlsx   产品.png     │
│                      PDF       XLSX       PNG           │
│                                                            │
│  📄         📹         🗜️         📝         💾          │
│  发票.pdf   视频.mp4   压缩.zip   说明.txt   CAD.dwg     │
│  PDF       MP4       ZIP       TXT       DWG           │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

## 🚀 在订单详情页使用

```typescript
// app/orders/[id]/page.tsx

'use client'

import { useState, useEffect } from 'react'
import { FileGridView } from '@/components/files/file-grid-view'

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<any>(null)
  const [files, setFiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(false)

  useEffect(() => {
    loadOrder()
  }, [params.id])

  async function loadOrder() {
    const supabase = createClient()
    
    // 1. 加载订单信息
    const { data } = await supabase
      .from('orders')
      .select(`
        *,
        order_number,
        projects (
          name,
          customers (name)
        )
      `)
      .eq('id', params.id)
      .single()
    
    setOrder(data)
    
    // 2. 加载订单文件
    if (data) {
      await loadFiles(
        data.projects.customers.name,
        data.projects.name,
        data.order_number
      )
    }
  }

  async function loadFiles(customerName: string, projectName: string, orderNumber: string) {
    setLoading(true)
    
    try {
      const response = await fetch('/api/storage/list/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'entity',
          customerName,
          projectName,
          entityType: 'orders',
          entityNumber: orderNumber
        })
      })
      
      const result = await response.json()
      
      if (result.success) {
        setFiles(result.files)
      }
    } finally {
      setLoading(false)
    }
  }

  function handleRefresh() {
    if (order) {
      loadFiles(
        order.projects.customers.name,
        order.projects.name,
        order.order_number
      )
    }
  }

  function handleFileDelete() {
    // 删除后刷新列表
    handleRefresh()
  }

  return (
    <div className="space-y-6">
      {/* 订单基本信息 */}
      <Card>
        <CardHeader>
          <CardTitle>订单详情 - {order?.order_number}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* ... 订单信息 ... */}
        </CardContent>
      </Card>

      {/* 文件网格视图 */}
      <FileGridView
        files={files}
        loading={loading}
        onRefresh={handleRefresh}
        onFileDelete={handleFileDelete}
        autoRefresh={autoRefresh}
        onAutoRefreshChange={setAutoRefresh}
      />
    </div>
  )
}
```

## 📊 API 返回格式

### GET /api/storage/list/quick

**请求**：
```json
{
  "type": "entity",
  "customerName": "阿里巴巴",
  "projectName": "2024年度项目",
  "entityType": "orders",
  "entityNumber": "ORD-2024-00001"
}
```

**响应**：
```json
{
  "success": true,
  "type": "entity",
  "queryPath": "5Y2_6YeM5be35be0/...",  // Base64 编码路径
  "displayPath": "阿里巴巴/2024年度项目/orders/ORD-2024-00001",
  "files": [
    {
      "name": "5Y2_6YeM5be35be0/.../1765290777123_0_5Zu-5byP5Y-R56W8.pdf",  // 原始存储路径
      "path": "5Y2_6YeM5be35be0/.../1765290777123_0_5Zu-5byP5Y-R56W8.pdf",  // 原始存储路径
      "displayName": "形式发票.pdf",  // ✅ Base64 解码后的文件名
      "displayPath": "阿里巴巴/2024年度项目/orders/ORD-2024-00001/形式发票.pdf",  // ✅ 解码后的完整路径
      "size": 245678,
      "mimeType": "application/pdf",
      "createdAt": "2025-12-09T16:00:00Z",
      "updatedAt": "2025-12-09T16:00:00Z"
    }
  ],
  "total": 15
}
```

## 🎨 文件类型图标和颜色

| 文件类型 | 图标 | 颜色 | 背景色 |
|---------|------|------|--------|
| Excel (xlsx, xls, csv) | 📊 | 绿色 | bg-green-50 |
| Word (docx, doc) | 📄 | 蓝色 | bg-blue-50 |
| PDF | 📕 | 红色 | bg-red-50 |
| 图片 (png, jpg, etc) | 🖼️ | 紫色 | bg-purple-50 |
| CAD (dwg, dxf) | 📐 | 橙色 | bg-orange-50 |
| 3D (step, stl) | 🔺 | 青色 | bg-cyan-50 |
| 压缩 (zip, rar) | 🗜️ | 黄色 | bg-yellow-50 |
| 视频 (mp4, avi) | 📹 | 粉色 | bg-pink-50 |
| 音频 (mp3, wav) | 🎵 | 靛青 | bg-indigo-50 |
| 代码 (js, py) | </> | 灰色 | bg-gray-50 |
| 文本 (txt, md) | 📝 | 灰色 | bg-gray-50 |

## 🔍 文件预览

### 支持预览的格式
- **图片**：png, jpg, jpeg, gif, bmp, svg, webp, ico
- **PDF**：pdf

### 预览效果
点击可预览的文件后，会打开全屏模态框：
- 图片：直接显示
- PDF：使用 iframe 嵌入显示
- 提供下载和关闭按钮

### 不支持预览的格式
点击后直接下载文件。

## 🗂️ 文件夹浏览

### 目录结构示例
```
阿里巴巴/
├─ 2024年度项目/
│   ├─ orders/
│   │   ├─ ORD-2024-00001/
│   │   │   ├─ 形式发票.pdf
│   │   │   ├─ 装箱单.xlsx
│   │   │   └─ 产品图片.png
│   │   └─ ORD-2024-00002/
│   ├─ rfqs/
│   └─ products/
```

### 导航功能
1. **点击文件夹**：进入子目录
2. **点击面包屑**：快速跳转到任意父目录
3. **点击"根目录"**：返回根目录
4. **点击"←"按钮**：返回上一级

## 📱 响应式设计

```typescript
// 网格列数自动适应
<div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
```

- **手机**：4 列
- **平板**：6 列
- **桌面**：8 列

## 🎯 组件 Props

```typescript
interface FileGridViewProps {
  files: Array<{
    name: string          // 原始存储路径
    path: string          // 原始存储路径
    displayName: string   // ✅ 解码后的文件名
    displayPath: string   // ✅ 解码后的完整路径
    size: number
    mimeType?: string
    metadata?: any
  }>
  loading?: boolean                      // 加载状态
  onRefresh?: () => void                 // 刷新回调
  onFileDelete?: (path: string) => void  // 删除回调
  autoRefresh?: boolean                  // 是否自动刷新
  onAutoRefreshChange?: (enabled: boolean) => void  // 自动刷新切换
}
```

## 🔄 自动刷新

### 启用自动刷新
```typescript
const [autoRefresh, setAutoRefresh] = useState(true)

<FileGridView
  files={files}
  autoRefresh={autoRefresh}
  onAutoRefreshChange={setAutoRefresh}
/>
```

### 刷新间隔
建议在父组件使用 `useEffect` + `setInterval`：
```typescript
useEffect(() => {
  if (!autoRefresh) return
  
  const interval = setInterval(() => {
    loadFiles(true) // 静默刷新
  }, 5000) // 每 5 秒
  
  return () => clearInterval(interval)
}, [autoRefresh])
```

## 🎨 完整示例截图文字描述

```
┌──────────────────────────────────────────────────────────────┐
│ 文件列表                        共 12 个文件    [刷新] [自动刷新]│
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  [🏠] [←]  根目录 > 阿里巴巴 > 2024年度项目 > orders > ORD-001│
│                                                              │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐           │
│  │    📊   │ │    📄   │ │    🖼️   │ │    📕   │           │
│  │ 报价单   │ │  合同   │ │ 产品图   │ │  发票   │           │
│  │  XLSX   │ │  DOCX   │ │   PNG   │ │   PDF   │           │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘           │
│    [⬇][🗑️]    [⬇][🗑️]    [⬇][🗑️]    [⬇][🗑️]           │
│  (鼠标悬停显示操作按钮)                                      │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

## 📝 总结

- ✅ **Base64 解码**：API 自动解码，显示中文文件名
- ✅ **网格视图**：参考 filetest，美观易用
- ✅ **文件图标**：根据类型显示不同颜色和图标
- ✅ **悬停操作**：鼠标悬停显示下载/删除按钮
- ✅ **文件预览**：图片和 PDF 支持预览
- ✅ **面包屑导航**：类似 Windows 资源管理器
- ✅ **响应式**：适配手机/平板/桌面
