# 业务文档管理 API 文档

基于网盘功能的业务文档管理接口，用于保存、查询和管理各类业务文档（PI、CI、装箱单等）。

## 目录结构规范

### 自动路径构建
```
客户名称/项目名称/文档类型/文件名
客户名称/文档类型/文件名
文档类型/文件名
```

### 文档类型（documentType）
- `pi` - Proforma Invoice（形式发票）
- `ci` - Commercial Invoice（商业发票）
- `packing_list` - 装箱单
- `bill_of_lading` - 提单
- `certificate_of_origin` - 原产地证
- `inspection_report` - 验货报告
- `contract` - 合同
- `purchase_order` - 采购订单
- `quotation` - 报价单
- `others` - 其他

### 示例路径
```
华为技术有限公司/5G基站项目/pi/PI-2025-00001.pdf
小米科技/quotation/报价单-20251210.xlsx
contracts/供应商合同-2025.pdf
```

---

## 1. 保存文档

**接口**: `POST /api/documents/save`

**Content-Type**: `multipart/form-data`

### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `file` | File | ✅ | 要上传的文件 |
| `documentType` | string | ✅ | 文档类型 |
| `customerId` | string | ❌ | 客户ID |
| `customerName` | string | ❌ | 客户名称（用于构建目录） |
| `projectId` | string | ❌ | 项目ID |
| `projectName` | string | ❌ | 项目名称（用于构建目录） |
| `orderId` | string | ❌ | 订单ID |
| `orderNumber` | string | ❌ | 订单号 |
| `quotationId` | string | ❌ | 报价单ID |
| `quotationNumber` | string | ❌ | 报价单号 |
| `customPath` | string | ❌ | 自定义路径（优先级最高） |
| `metadata` | string | ❌ | 额外元数据（JSON字符串） |

### 请求示例

#### JavaScript/TypeScript

```typescript
// 示例1：保存 PI 文档（自动构建路径）
const formData = new FormData()
formData.append('file', pdfFile)
formData.append('documentType', 'pi')
formData.append('customerName', '华为技术有限公司')
formData.append('projectName', '5G基站项目')
formData.append('orderId', 'order-uuid-123')
formData.append('orderNumber', 'ORD-2025-00001')
formData.append('metadata', JSON.stringify({
  generatedBy: 'system',
  version: '1.0'
}))

const response = await fetch('/api/documents/save', {
  method: 'POST',
  body: formData
})

const result = await response.json()
console.log('文件保存成功:', result.data.path)

// 示例2：使用自定义路径
const formData2 = new FormData()
formData2.append('file', pdfFile)
formData2.append('documentType', 'pi')
formData2.append('customPath', '华为/特殊项目/PI文档')

// 示例3：保存报价单
const formData3 = new FormData()
formData3.append('file', excelFile)
formData3.append('documentType', 'quotation')
formData3.append('customerName', '小米科技')
formData3.append('quotationId', 'quot-uuid-456')
formData3.append('quotationNumber', 'QT-2025-00001')
```

#### cURL

```bash
curl -X POST http://localhost:3001/api/documents/save \
  -F "file=@/path/to/PI-2025-00001.pdf" \
  -F "documentType=pi" \
  -F "customerName=华为技术有限公司" \
  -F "projectName=5G基站项目" \
  -F "orderNumber=ORD-2025-00001"
```

### 响应示例

```json
{
  "success": true,
  "data": {
    "id": "uuid-generated",
    "path": "5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4LzVH5Z+65bGZ6aG555uu/pi/20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf",
    "originalFilename": "PI-2025-00001.pdf",
    "size": 245678,
    "type": "application/pdf",
    "documentType": "pi",
    "publicUrl": "https://xxx.supabase.co/storage/v1/object/public/documents/...",
    "uploadedAt": "2025-12-10T06:30:22.000Z"
  }
}
```

---

## 2. 查询文档

**接口**: `GET /api/documents/query`

### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `documentType` | string | ❌ | 文档类型筛选 |
| `customerId` | string | ❌ | 客户ID筛选 |
| `customerName` | string | ❌ | 客户名称（模糊匹配） |
| `projectId` | string | ❌ | 项目ID筛选 |
| `projectName` | string | ❌ | 项目名称筛选 |
| `orderId` | string | ❌ | 订单ID筛选 |
| `orderNumber` | string | ❌ | 订单号筛选 |
| `quotationId` | string | ❌ | 报价单ID筛选 |
| `quotationNumber` | string | ❌ | 报价单号筛选 |
| `path` | string | ❌ | 直接按路径查询 |
| `filename` | string | ❌ | 文件名（模糊匹配） |
| `startDate` | string | ❌ | 开始日期（ISO格式） |
| `endDate` | string | ❌ | 结束日期（ISO格式） |
| `limit` | number | ❌ | 返回数量（默认50） |
| `offset` | number | ❌ | 分页偏移（默认0） |

### 请求示例

```typescript
// 示例1：查询某个订单的所有文档
const response = await fetch('/api/documents/query?orderId=order-uuid-123')

// 示例2：查询某个客户的 PI 文档
const response2 = await fetch('/api/documents/query?customerName=华为技术有限公司&documentType=pi')

// 示例3：查询某个项目的所有文档
const response3 = await fetch('/api/documents/query?customerName=华为技术有限公司&projectName=5G基站项目')

// 示例4：按路径查询
const response4 = await fetch('/api/documents/query?path=5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/pi')

// 示例5：文件名搜索 + 日期范围
const response5 = await fetch('/api/documents/query?filename=PI&startDate=2025-12-01&endDate=2025-12-31')

// 示例6：分页查询
const response6 = await fetch('/api/documents/query?limit=20&offset=0')
```

### 响应示例

```json
{
  "success": true,
  "data": {
    "files": [
      {
        "id": "file-uuid-1",
        "name": "20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf",
        "originalFilename": "PI-2025-00001.pdf",
        "path": "5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/5Z+65bGZ6aG555uu/pi/20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf",
        "size": 245678,
        "type": "application/pdf",
        "createdAt": "2025-12-10T06:30:22.000Z",
        "updatedAt": "2025-12-10T06:30:22.000Z",
        "downloadUrl": "https://xxx.supabase.co/storage/v1/object/sign/documents/...?token=xxx",
        "pathInfo": {
          "fullPath": "...",
          "segments": [
            { "encoded": "5Y2O5Li6...", "decoded": "华为技术有限公司" },
            { "encoded": "5Z+65bGZ...", "decoded": "5G基站项目" },
            { "encoded": "pi", "decoded": "pi" }
          ],
          "depth": 4
        }
      },
      {
        "id": "file-uuid-2",
        "name": "20251209_120000_Q0ktMjAyNS0wMDAwMS5wZGY=.pdf",
        "originalFilename": "CI-2025-00001.pdf",
        "path": "5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/ci/20251209_120000_Q0ktMjAyNS0wMDAwMS5wZGY=.pdf",
        "size": 189234,
        "type": "application/pdf",
        "createdAt": "2025-12-09T04:00:00.000Z",
        "updatedAt": "2025-12-09T04:00:00.000Z",
        "downloadUrl": "https://xxx.supabase.co/storage/v1/object/sign/documents/...?token=xxx"
      }
    ],
    "total": 15,
    "page": 1,
    "pageSize": 50,
    "hasMore": false
  }
}
```

---

## 3. 获取单个文档

**接口**: `GET /api/documents/[id]`

### 路径参数

- `id`: 文件路径（URL编码）

或使用查询参数：
- `path`: 文件完整路径

### 请求示例

```typescript
// 方式1：使用路径参数
const encodedPath = encodeURIComponent('5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/pi/20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf')
const response = await fetch(`/api/documents/${encodedPath}`)

// 方式2：使用查询参数
const response2 = await fetch('/api/documents/any?path=5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/pi/20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf')
```

### 响应示例

```json
{
  "success": true,
  "data": {
    "id": "file-uuid",
    "name": "20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf",
    "originalFilename": "PI-2025-00001.pdf",
    "path": "5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/pi/20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf",
    "size": 245678,
    "type": "application/pdf",
    "createdAt": "2025-12-10T06:30:22.000Z",
    "updatedAt": "2025-12-10T06:30:22.000Z",
    "downloadUrl": "https://xxx.supabase.co/storage/v1/object/sign/documents/...?token=xxx",
    "publicUrl": "https://xxx.supabase.co/storage/v1/object/public/documents/...",
    "pathInfo": {
      "fullPath": "...",
      "segments": [...],
      "depth": 4,
      "directory": "5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/pi",
      "filename": "20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf"
    }
  }
}
```

---

## 4. 删除文档

**接口**: `DELETE /api/documents/[id]`

### 路径参数

- `id`: 文件路径（URL编码）

或请求体：
```json
{
  "path": "文件路径"
}
```

### 请求示例

```typescript
// 方式1：使用路径参数
const encodedPath = encodeURIComponent('5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/pi/20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf')
const response = await fetch(`/api/documents/${encodedPath}`, {
  method: 'DELETE'
})

// 方式2：使用请求体
const response2 = await fetch('/api/documents/any', {
  method: 'DELETE',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    path: '5Y2O5Li65oqA5pyv5pyJ6ZmQ5YWs5Y+4/pi/20251210_143022_UEktMjAyNS0wMDAwMS5wZGY=.pdf'
  })
})
```

### 响应示例

```json
{
  "success": true,
  "message": "文档已删除"
}
```

---

## 业务场景示例

### 场景1：生成 PI 后保存

```typescript
async function saveGeneratedPI(orderId: string, pdfBlob: Blob) {
  // 1. 获取订单信息
  const order = await fetchOrder(orderId)
  
  // 2. 创建文件对象
  const file = new File([pdfBlob], `PI-${order.order_number}.pdf`, {
    type: 'application/pdf'
  })
  
  // 3. 上传到网盘
  const formData = new FormData()
  formData.append('file', file)
  formData.append('documentType', 'pi')
  formData.append('customerName', order.customer_name)
  formData.append('projectName', order.project_name)
  formData.append('orderId', orderId)
  formData.append('orderNumber', order.order_number)
  formData.append('metadata', JSON.stringify({
    generatedAt: new Date().toISOString(),
    generatedBy: 'system',
    orderAmount: order.total_amount
  }))
  
  const response = await fetch('/api/documents/save', {
    method: 'POST',
    body: formData
  })
  
  const result = await response.json()
  
  if (result.success) {
    console.log('PI 保存成功:', result.data.path)
    // 可以将路径保存到订单记录中
    await updateOrder(orderId, {
      pi_document_path: result.data.path,
      pi_document_url: result.data.publicUrl
    })
  }
  
  return result
}
```

### 场景2：查看订单的 PI 文档

```typescript
async function viewOrderPI(orderId: string) {
  // 1. 查询订单的 PI 文档
  const response = await fetch(`/api/documents/query?orderId=${orderId}&documentType=pi`)
  const result = await response.json()
  
  if (result.success && result.data.files.length > 0) {
    const piFile = result.data.files[0]
    
    // 2. 获取下载URL
    console.log('PI 文件信息:', {
      name: piFile.originalFilename,
      size: piFile.size,
      createdAt: piFile.createdAt,
      downloadUrl: piFile.downloadUrl
    })
    
    // 3. 在新窗口打开或下载
    window.open(piFile.downloadUrl, '_blank')
    
    return piFile
  } else {
    console.log('未找到 PI 文档')
    return null
  }
}
```

### 场景3：列出客户的所有文档

```typescript
async function listCustomerDocuments(customerName: string, page = 1, pageSize = 20) {
  const offset = (page - 1) * pageSize
  
  const response = await fetch(
    `/api/documents/query?customerName=${encodeURIComponent(customerName)}&limit=${pageSize}&offset=${offset}`
  )
  
  const result = await response.json()
  
  if (result.success) {
    console.log(`客户 ${customerName} 的文档:`, result.data.files)
    console.log(`总共 ${result.data.total} 个文档，当前第 ${result.data.page} 页`)
    
    return result.data
  }
  
  return null
}
```

### 场景4：按日期范围查询文档

```typescript
async function getDocumentsByDateRange(startDate: string, endDate: string, documentType?: string) {
  const params = new URLSearchParams({
    startDate,
    endDate
  })
  
  if (documentType) {
    params.append('documentType', documentType)
  }
  
  const response = await fetch(`/api/documents/query?${params}`)
  const result = await response.json()
  
  if (result.success) {
    console.log(`找到 ${result.data.total} 个文档`)
    return result.data.files
  }
  
  return []
}

// 使用示例
const piDocuments = await getDocumentsByDateRange(
  '2025-12-01',
  '2025-12-31',
  'pi'
)
```

---

## 错误处理

### 常见错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权（未登录） |
| 404 | 文件不存在 |
| 500 | 服务器错误 |

### 错误响应格式

```json
{
  "error": "错误描述",
  "details": "详细错误信息"
}
```

---

## 注意事项

1. **文件名编码**: 所有中文文件名和目录名都会自动进行 Base64 编码存储
2. **URL有效期**: 签名URL（downloadUrl）有效期为1小时，需要下载时重新获取
3. **权限控制**: 所有接口都需要用户登录认证
4. **路径规范**: 
   - customPath 优先级最高
   - 自动构建路径：客户名 → 项目名 → 文档类型
   - 所有路径都会自动编码
5. **文件大小**: 建议单个文件不超过 50MB
6. **并发上传**: 支持多文件并发上传

---

## 相关文件

- `app/api/documents/save/route.ts` - 保存文档接口
- `app/api/documents/query/route.ts` - 查询文档接口
- `app/api/documents/[id]/route.ts` - 单个文档操作接口
- `lib/supabase/storage-sync.ts` - 文件同步工具函数
