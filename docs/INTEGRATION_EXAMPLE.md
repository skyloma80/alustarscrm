# 文件管理系统集成示例

## 📌 实际业务场景：订单详情页集成文件管理

### 场景说明
在订单详情页添加文件上传和查看功能，用户可以：
1. 上传订单相关文件（合同、发票、装箱单等）
2. 查看该订单的所有文件
3. 下载文件
4. 删除文件

### 完整代码示例

```typescript
// app/orders/[id]/page.tsx

'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Upload, Download, Trash2, FileIcon } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<any>(null)
  const [files, setFiles] = useState<any[]>([])
  const [uploading, setUploading] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const { toast } = useToast()

  // 加载订单信息
  useEffect(() => {
    async function loadOrder() {
      const supabase = createClient()
      
      // 查询订单信息（包含客户和项目名称）
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_number,
          projects (
            name,
            customers (
              name
            )
          )
        `)
        .eq('id', params.id)
        .single()
      
      if (error) {
        console.error('加载订单失败:', error)
        return
      }
      
      setOrder(data)
      
      // 加载该订单的文件
      await loadOrderFiles(
        data.projects.customers.name,
        data.projects.name,
        data.order_number
      )
    }
    
    loadOrder()
  }, [params.id])

  // 加载订单文件
  async function loadOrderFiles(
    customerName: string,
    projectName: string,
    orderNumber: string
  ) {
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
    } catch (error) {
      console.error('加载文件失败:', error)
    }
  }

  // 文件选择处理
  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files))
    }
  }

  // 上传文件
  async function handleUpload() {
    if (selectedFiles.length === 0 || !order) return

    setUploading(true)

    try {
      const formData = new FormData()
      
      // 添加路径配置
      formData.append('customerName', order.projects.customers.name)
      formData.append('projectName', order.projects.name)
      formData.append('directoryType', 'orders')
      formData.append('entityName', order.order_number)
      formData.append('allowOverwrite', 'false')
      
      // 添加文件
      selectedFiles.forEach((file, index) => {
        formData.append(`file${index}`, file)
      })
      
      // 上传
      const response = await fetch('/api/storage/upload', {
        method: 'POST',
        body: formData
      })
      
      const result = await response.json()
      
      if (result.success) {
        toast({
          title: '上传成功',
          description: `成功上传 ${result.stats.success} 个文件`
        })
        
        // 清空选择
        setSelectedFiles([])
        
        // 重新加载文件列表
        await loadOrderFiles(
          order.projects.customers.name,
          order.projects.name,
          order.order_number
        )
      } else {
        throw new Error(result.error || '上传失败')
      }
    } catch (error) {
      console.error('上传失败:', error)
      toast({
        title: '上传失败',
        description: error instanceof Error ? error.message : '请重试',
        variant: 'destructive'
      })
    } finally {
      setUploading(false)
    }
  }

  // 下载文件
  async function handleDownload(filePath: string, displayName: string) {
    try {
      const supabase = createClient()
      
      // 下载文件
      const { data, error } = await supabase.storage
        .from('documents')
        .download(filePath)
      
      if (error) throw error
      
      // 创建下载链接
      const url = URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = displayName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast({
        title: '下载成功',
        description: `文件 ${displayName} 已下载`
      })
    } catch (error) {
      console.error('下载失败:', error)
      toast({
        title: '下载失败',
        description: error instanceof Error ? error.message : '请重试',
        variant: 'destructive'
      })
    }
  }

  // 删除文件
  async function handleDelete(filePath: string, displayName: string) {
    if (!confirm(`确定要删除文件 "${displayName}" 吗？`)) return

    try {
      const supabase = createClient()
      
      const { error } = await supabase.storage
        .from('documents')
        .remove([filePath])
      
      if (error) throw error
      
      toast({
        title: '删除成功',
        description: `文件 ${displayName} 已删除`
      })
      
      // 重新加载文件列表
      if (order) {
        await loadOrderFiles(
          order.projects.customers.name,
          order.projects.name,
          order.order_number
        )
      }
    } catch (error) {
      console.error('删除失败:', error)
      toast({
        title: '删除失败',
        description: error instanceof Error ? error.message : '请重试',
        variant: 'destructive'
      })
    }
  }

  if (!order) {
    return <div>加载中...</div>
  }

  return (
    <div className="space-y-6">
      {/* 订单基本信息 */}
      <Card>
        <CardHeader>
          <CardTitle>订单详情</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">订单号</p>
              <p className="font-medium">{order.order_number}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">客户</p>
              <p className="font-medium">{order.projects.customers.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">项目</p>
              <p className="font-medium">{order.projects.name}</p>
            </div>
            {/* 其他订单信息... */}
          </div>
        </CardContent>
      </Card>

      {/* 文件管理 */}
      <Card>
        <CardHeader>
          <CardTitle>订单文件</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 文件上传 */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
            <input
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
              disabled={uploading}
            />
            
            <div className="text-center">
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <div className="mt-4">
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer text-primary hover:text-primary/80"
                >
                  点击选择文件
                </label>
                <p className="text-sm text-muted-foreground mt-1">
                  支持多文件上传，支持中文文件名
                </p>
              </div>
              
              {selectedFiles.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium">
                    已选择 {selectedFiles.length} 个文件
                  </p>
                  <div className="mt-2 space-y-1">
                    {selectedFiles.map((file, index) => (
                      <p key={index} className="text-sm text-muted-foreground">
                        {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </p>
                    ))}
                  </div>
                  <Button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="mt-4"
                  >
                    {uploading ? '上传中...' : '开始上传'}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* 文件列表 */}
          <div>
            <h3 className="font-medium mb-3">已上传文件 ({files.length})</h3>
            {files.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                暂无文件
              </p>
            ) : (
              <div className="space-y-2">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <FileIcon className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{file.displayName}</p>
                        <p className="text-sm text-muted-foreground">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownload(file.path, file.displayName)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(file.path, file.displayName)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
```

## 🔧 关键点说明

### 1. 查询订单信息时获取完整路径信息
```typescript
const { data } = await supabase
  .from('orders')
  .select(`
    *,
    order_number,
    projects (
      name,
      customers (
        name
      )
    )
  `)
```

### 2. 使用快捷查询API
```typescript
// 查询该订单的所有文件
const response = await fetch('/api/storage/list/quick', {
  method: 'POST',
  body: JSON.stringify({
    type: 'entity',
    customerName: '阿里巴巴',
    projectName: '2024年度项目',
    entityType: 'orders',
    entityNumber: 'ORD-2024-00001'
  })
})
```

### 3. FormData 上传
```typescript
const formData = new FormData()
formData.append('customerName', customerName)
formData.append('projectName', projectName)
formData.append('directoryType', 'orders')
formData.append('entityName', orderNumber)
selectedFiles.forEach((file, i) => {
  formData.append(`file${i}`, file)
})
```

## 📊 目录结构效果

创建订单 `ORD-2024-00001` 后，文件会自动存储在：

```
documents/
└─ 阿里巴巴/                    (客户目录)
   └─ 2024年度项目/             (项目目录)
      └─ orders/               (订单类型目录)
         └─ ORD-2024-00001/    (具体订单目录)
            ├─ 形式发票.pdf
            ├─ 装箱单.xlsx
            └─ 产品照片.jpg
```

## ✨ 优势体现

1. **无需维护 files 表**：不用担心数据不一致
2. **自动目录组织**：文件按业务结构自动分类
3. **中文完美支持**：文件名和目录名都支持中文
4. **简单直观**：通过业务名称直接查询文件
5. **易于扩展**：添加新业务类型只需添加新的 directoryType

## 🚀 其他业务实体集成

### RFQ 详情页
```typescript
// 查询 RFQ 文件
await fetch('/api/storage/list/quick', {
  method: 'POST',
  body: JSON.stringify({
    type: 'entity',
    customerName,
    projectName,
    entityType: 'rfqs',
    entityNumber: rfqNumber
  })
})
```

### 产品详情页
```typescript
// 查询产品文件
await fetch('/api/storage/list/quick', {
  method: 'POST',
  body: JSON.stringify({
    type: 'entity',
    customerName,
    projectName,
    entityType: 'products',
    entityNumber: productName
  })
})
```

### 项目详情页
```typescript
// 查询项目所有文件（递归）
await fetch('/api/storage/list/quick', {
  method: 'POST',
  body: JSON.stringify({
    type: 'project',
    customerName,
    projectName
  })
})
```

## 📝 总结

这个纯目录结构方案最大的优势是**简单直观**：
- ✅ 不需要维护复杂的数据库关系
- ✅ 文件组织结构一目了然
- ✅ 通过业务名称即可查找文件
- ✅ 完美支持中文
- ✅ 易于理解和维护
