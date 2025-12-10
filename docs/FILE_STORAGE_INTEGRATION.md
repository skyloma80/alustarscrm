# 文件存储集成指南 - 纯目录结构方案

## 📋 设计理念

### ❌ 不使用
- `files` 表（不保存文件元数据到数据库）
- 外键关联（customer_id、project_id 等）
- 业务表中的文件字段

### ✅ 使用
- **纯目录结构**：客户名/项目名/rfqs/订单号/文件名
- **按名称查询**：通过业务实体名称组织和查找文件
- **自动创建目录**：创建业务实体时自动创建对应目录
- **中文完美支持**：Base64 编码/解码

## 🗂️ 标准目录结构

```
Supabase Storage (documents bucket)/
├─ 阿里巴巴/                    ← 客户目录
│   ├─ 2024年度项目/            ← 项目目录
│   │   ├─ rfqs/               ← RFQ目录
│   │   │   ├─ RFQ-2024-00001/
│   │   │   │   ├─ 询价单.pdf
│   │   │   │   └─ 技术规格.docx
│   │   │   └─ RFQ-2024-00002/
│   │   ├─ pos/                ← 采购订单目录
│   │   │   └─ PO-2024-00001/
│   │   │       └─ 采购合同.pdf
│   │   ├─ orders/             ← 销售订单目录
│   │   │   └─ ORD-2024-00001/
│   │   │       ├─ 形式发票.pdf
│   │   │       └─ 装箱单.xlsx
│   │   ├─ quotations/         ← 报价单目录
│   │   │   └─ QUO-2024-00001/
│   │   ├─ products/           ← 产品目录
│   │   │   └─ 拉盘中心螺栓/
│   │   │       ├─ 产品图片.png
│   │   │       └─ 3D模型.step
│   │   └─ general/            ← 项目通用文件
│   │       └─ 项目计划.xlsx
│   └─ 2025年度项目/
└─ 腾讯/
    └─ 微信支付项目/
```

## 🔧 核心工具函数

### 1. 路径生成 (`lib/utils/storage-paths.ts`)

```typescript
import { 
  getCustomerPath,      // 客户目录路径
  getProjectPath,       // 项目目录路径
  getEntityPath,        // 实体目录路径（RFQ/订单等）
  getFullFilePath       // 完整文件路径
} from '@/lib/utils/storage-paths'

// 示例
const customerPath = getCustomerPath('阿里巴巴')
// 返回: '5Y2_6YeM5be35be0' (Base64编码)

const projectPath = getProjectPath('阿里巴巴', '2024年度项目')
// 返回: '5Y2_6YeM5be35be0/MjAyNOW5tOW6puWNueebrg'

const entityPath = getEntityPath({
  customerName: '阿里巴巴',
  projectName: '2024年度项目',
  directoryType: 'orders',
  entityName: 'ORD-2024-00001'
})
// 返回: '5Y2_6YeM5be35be0/MjAyNOW5tOW6puWNueebrg/orders/T1JELTIWMJQTMDAWMDE'

const filePath = getFullFilePath(
  {
    customerName: '阿里巴巴',
    projectName: '2024年度项目',
    directoryType: 'orders',
    entityName: 'ORD-2024-00001'
  },
  '形式发票.pdf',
  0
)
// 返回: 完整存储路径（含时间戳和编码文件名）
```

### 2. 目录管理 (`lib/supabase/storage-directories.ts`)

```typescript
import {
  createCustomerDirectory,
  createProjectDirectory,
  createEntityDirectory,
  listDirectoryRecursive
} from '@/lib/supabase/storage-directories'

// 创建客户目录
await createCustomerDirectory('阿里巴巴')

// 创建项目目录（自动创建标准子目录）
await createProjectDirectory('阿里巴巴', '2024年度项目')
// 自动创建: rfqs/, pos/, orders/, quotations/, products/, general/

// 创建实体目录
await createEntityDirectory({
  customerName: '阿里巴巴',
  projectName: '2024年度项目',
  directoryType: 'orders',
  entityName: 'ORD-2024-00001'
})

// 列出目录下所有文件（递归）
const { files } = await listDirectoryRecursive('5Y2_6YeM5be35be0/...')
```

## 📝 业务流程集成

### 1. 创建客户时

```typescript
// app/api/customers/route.ts

import { initializeCustomerDirectory } from '@/lib/utils/business-directory-hooks'

export async function POST(request: Request) {
  const body = await request.json()
  
  // 1. 创建客户记录
  const { data: customer, error } = await supabase
    .from('customers')
    .insert({
      name: body.name,
      short_name: body.short_name,
      // ... 其他字段
    })
    .select()
    .single()
  
  if (error) throw error
  
  // 2. 初始化客户目录
  await initializeCustomerDirectory(customer.name)
  
  return NextResponse.json(customer)
}
```

### 2. 创建项目时

```typescript
// app/api/projects/route.ts

import { initializeProjectDirectory } from '@/lib/utils/business-directory-hooks'

export async function POST(request: Request) {
  const body = await request.json()
  
  // 1. 查询客户名称
  const { data: customer } = await supabase
    .from('customers')
    .select('name')
    .eq('id', body.customer_id)
    .single()
  
  // 2. 创建项目记录
  const { data: project, error } = await supabase
    .from('projects')
    .insert({
      customer_id: body.customer_id,
      name: body.name,
      // ... 其他字段
    })
    .select()
    .single()
  
  if (error) throw error
  
  // 3. 初始化项目目录（自动创建 rfqs、orders 等子目录）
  await initializeProjectDirectory(customer.name, project.name)
  
  return NextResponse.json(project)
}
```

### 3. 创建订单时

```typescript
// app/api/orders/route.ts

import { initializeOrderDirectory } from '@/lib/utils/business-directory-hooks'

export async function POST(request: Request) {
  const body = await request.json()
  
  // 1. 查询客户和项目名称
  const { data: project } = await supabase
    .from('projects')
    .select('name, customers(name)')
    .eq('id', body.project_id)
    .single()
  
  // 2. 创建订单记录
  const { data: order, error } = await supabase
    .from('orders')
    .insert({
      project_id: body.project_id,
      order_number: body.order_number,
      // ... 其他字段
    })
    .select()
    .single()
  
  if (error) throw error
  
  // 3. 初始化订单目录
  await initializeOrderDirectory(
    project.customers.name,
    project.name,
    order.order_number
  )
  
  return NextResponse.json(order)
}
```

### 4. 创建 RFQ 时

```typescript
// app/api/rfqs/route.ts

import { initializeRFQDirectory } from '@/lib/utils/business-directory-hooks'

export async function POST(request: Request) {
  const body = await request.json()
  
  // 1. 查询项目和客户
  const { data: project } = await supabase
    .from('projects')
    .select('name, customers(name)')
    .eq('id', body.project_id)
    .single()
  
  // 2. 创建 RFQ
  const { data: rfq, error } = await supabase
    .from('rfqs')
    .insert({
      project_id: body.project_id,
      rfq_number: body.rfq_number,
      // ...
    })
    .select()
    .single()
  
  if (error) throw error
  
  // 3. 初始化 RFQ 目录
  await initializeRFQDirectory(
    project.customers.name,
    project.name,
    rfq.rfq_number
  )
  
  return NextResponse.json(rfq)
}
```

## 📤 文件上传

### 前端组件示例

```typescript
// components/file-uploader.tsx

async function handleUpload(files: File[], config: {
  customerName: string
  projectName?: string
  directoryType?: string
  entityName?: string
}) {
  const formData = new FormData()
  
  // 添加路径配置
  formData.append('customerName', config.customerName)
  if (config.projectName) formData.append('projectName', config.projectName)
  if (config.directoryType) formData.append('directoryType', config.directoryType)
  if (config.entityName) formData.append('entityName', config.entityName)
  formData.append('allowOverwrite', 'false')
  
  // 添加文件
  files.forEach((file, index) => {
    formData.append(`file${index}`, file)
  })
  
  // 上传
  const response = await fetch('/api/storage/upload', {
    method: 'POST',
    body: formData
  })
  
  const result = await response.json()
  
  if (result.success) {
    console.log(`✅ 成功上传 ${result.stats.success} 个文件`)
  }
}

// 使用示例：上传到订单目录
await handleUpload(selectedFiles, {
  customerName: '阿里巴巴',
  projectName: '2024年度项目',
  directoryType: 'orders',
  entityName: 'ORD-2024-00001'
})
```

## 📥 文件查询

### 查询订单文件

```typescript
async function getOrderFiles(
  customerName: string,
  projectName: string,
  orderNumber: string
) {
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
  
  // result.files: 该订单下的所有文件
  // 每个文件包含：
  // - displayName: 原始中文文件名
  // - displayPath: 可读路径
  // - size: 文件大小
  // - metadata: 元数据
  
  return result.files
}

// 使用
const files = await getOrderFiles('阿里巴巴', '2024年度项目', 'ORD-2024-00001')
```

### 查询项目所有文件

```typescript
async function getProjectFiles(customerName: string, projectName: string) {
  const response = await fetch('/api/storage/list/quick', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'project',
      customerName,
      projectName
    })
  })
  
  const result = await response.json()
  return result.files  // 递归返回项目下所有文件
}
```

### 查询产品文件

```typescript
async function getProductFiles(
  customerName: string,
  projectName: string,
  productName: string
) {
  const response = await fetch(
    `/api/storage/list?customerName=${encodeURIComponent(customerName)}&projectName=${encodeURIComponent(projectName)}&directoryType=products&entityName=${encodeURIComponent(productName)}&recursive=true`
  )
  
  const result = await response.json()
  return result.files
}
```

## 🎯 UI 组件集成

### 在业务详情页显示文件

```typescript
// app/orders/[id]/page.tsx

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const [files, setFiles] = useState([])
  
  useEffect(() => {
    async function loadFiles() {
      // 1. 获取订单信息
      const { data: order } = await supabase
        .from('orders')
        .select('order_number, projects(name, customers(name))')
        .eq('id', params.id)
        .single()
      
      // 2. 查询该订单的所有文件
      const response = await fetch('/api/storage/list/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'entity',
          customerName: order.projects.customers.name,
          projectName: order.projects.name,
          entityType: 'orders',
          entityNumber: order.order_number
        })
      })
      
      const result = await response.json()
      setFiles(result.files)
    }
    
    loadFiles()
  }, [params.id])
  
  return (
    <div>
      <h2>订单文件</h2>
      <FileList files={files} />
    </div>
  )
}
```

## ✅ 优势

1. **简单直观**：目录结构即业务结构
2. **无需同步**：不用维护数据库文件表，避免数据不一致
3. **易于迁移**：可以直接在 Supabase Storage 中查看文件树
4. **中文支持**：完美支持中文文件名和目录名
5. **扩展性强**：添加新业务类型只需添加新目录
6. **性能优秀**：直接查询 Storage，无需 JOIN 多表

## 📚 API 汇总

### 目录管理 API
- `POST /api/storage/init-directory` - 初始化目录
  - type: 'customer' | 'project' | 'entity'
  - customerName, projectName, directoryType, entityName

### 文件上传 API
- `POST /api/storage/upload` - 上传文件
  - FormData: customerName, projectName, directoryType, entityName, files

### 文件查询 API
- `GET /api/storage/list` - 列出目录文件
  - Query: customerName, projectName, directoryType, entityName, recursive
  
- `POST /api/storage/list/quick` - 快捷查询
  - Body: type, customerName, projectName, entityType, entityNumber

## 🔄 迁移现有文件（可选）

如果已有 files 表，可以创建迁移脚本：

```typescript
// scripts/migrate-files-to-storage.ts

async function migrateFiles() {
  // 1. 读取 files 表
  const { data: files } = await supabase
    .from('files')
    .select('*, customers(name), projects(name)')
  
  // 2. 为每个文件移动到新目录结构
  for (const file of files) {
    const newPath = getFullFilePath({
      customerName: file.customers.name,
      projectName: file.projects.name,
      directoryType: file.category || 'general',
      entityName: file.ref_id // 如果有的话
    }, file.name, 0)
    
    // 3. 复制文件到新路径
    // ...
  }
}
```

## 🚀 下一步

1. 在所有创建业务实体的 API 中添加目录初始化调用
2. 更新文件上传组件使用新的路径结构
3. 更新文件列表组件按目录查询
4. （可选）迁移现有文件到新结构
5. （可选）删除 files 表
