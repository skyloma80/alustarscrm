# 收款凭证文件集成方案

## 📋 **现状分析**

### 已有的文件管理系统
```
1. Supabase Storage - 文件存储
2. files 表 - 文件元数据
3. FileManager 组件 - 文件管理界面
4. file-paths.ts - 路径生成规则
```

### 文件组织结构
```
{客户名}/
  └── {项目名}/
      └── orders/
          └── {订单号}/
              ├── PI/          - 形式发票
              ├── PO/          - 采购订单
              ├── contracts/   - 合同
              └── payment_receipts/ ← 新增：收款凭证
                  ├── receipt-20251204-001.jpg
                  ├── receipt-20251204-002.pdf
                  └── ...
```

---

## 🎯 **集成方案**

### 1. 数据库设计

#### files 表（已存在）
```sql
CREATE TABLE files (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  size BIGINT,
  type TEXT,
  
  -- 关联信息
  scope TEXT,           -- 'order'
  ref_id TEXT,          -- 订单 ID
  document_type TEXT,   -- 'payment_receipt' ← 新增类型
  
  uploaded_by UUID,
  created_at TIMESTAMPTZ,
  ...
)
```

#### order_payments 表修改
```sql
-- 当前（base64）
receipt_files JSONB  -- ["data:image/png;base64,..."]

-- 改为（文件 ID 引用）
receipt_files JSONB  -- ["file-id-1", "file-id-2"]
```

---

### 2. 文件上传流程

#### 前端（payment-record-dialog.tsx）
```typescript
// 1. 用户选择文件
handleFileUpload(files) {
  // 2. 上传到 API
  POST /api/orders/[orderId]/receipts/upload
  {
    payment_id: "xxx",
    files: [File, File]
  }
  
  // 3. 获得文件 ID
  response: {
    file_ids: ["file-1", "file-2"],
    urls: ["https://..."]
  }
  
  // 4. 保存到 receipt_files
  receipt_files: ["file-1", "file-2"]
}
```

#### 后端 API
```typescript
// POST /api/orders/[orderId]/receipts/upload
async function uploadReceipts() {
  // 1. 获取订单信息（客户、项目）
  const order = await getOrder(orderId)
  
  // 2. 生成文件路径
  const path = generateFilePathFromDB({
    scope: 'order',
    refId: orderId,
    category: 'payment_receipt',  // ← 新增 category
    fileName: file.name
  })
  // → "{客户名}/{项目名}/orders/{订单号}/payment_receipts/xxx.jpg"
  
  // 3. 上传到 Supabase Storage
  await supabase.storage
    .from('documents')
    .upload(path, file)
  
  // 4. 记录到 files 表
  const fileRecord = await supabase
    .from('files')
    .insert({
      name: file.name,
      path: path,
      scope: 'order',
      ref_id: orderId,
      document_type: 'payment_receipt',
      ...
    })
  
  // 5. 返回文件 ID
  return fileRecord.id
}
```

---

### 3. 文件预览流程

#### 前端（finance-manager-tab.tsx）
```typescript
// 点击凭证
handleReceiptClick(payment) {
  // 1. 获取文件 ID 列表
  const fileIds = payment.receipt_files  // ["file-1", "file-2"]
  
  // 2. 查询文件详情
  GET /api/files?ids=file-1,file-2
  
  // 3. 获得文件 URL
  files: [
    {
      id: "file-1",
      name: "receipt-1.jpg",
      url: "https://xxx.supabase.co/storage/v1/..."
    }
  ]
  
  // 4. 在对话框中预览
  <img src={file.url} />
}
```

---

## 🔧 **实施步骤**

### Phase 1: 路径生成器扩展（10分钟）
- [ ] 在 `file-paths.ts` 中添加 `payment_receipt` category
- [ ] 测试路径生成

### Phase 2: 文件上传 API（30分钟）
- [ ] 创建 `/api/orders/[orderId]/receipts/upload`
- [ ] 实现文件上传到 Storage
- [ ] 记录到 files 表
- [ ] 返回文件 ID

### Phase 3: 前端集成（30分钟）
- [ ] 修改 `payment-record-dialog.tsx`
  - 使用新的上传 API
  - 保存文件 ID 而非 base64
- [ ] 修改 `finance-manager-tab.tsx`
  - 从 files 表加载文件信息
  - 显示文件 URL

### Phase 4: 文件查询 API（20分钟）
- [ ] 创建 `/api/files` 或复用现有 API
- [ ] 支持批量查询文件详情
- [ ] 返回文件 URL

### Phase 5: 测试（30分钟）
- [ ] 上传凭证测试
- [ ] 预览凭证测试
- [ ] 审核流程测试
- [ ] FileManager 显示测试

**总耗时**: 约 2 小时

---

## 📂 **文件路径示例**

```
ABC-Corp/
  └── Project-Alpha/
      └── orders/
          └── ORD-2025-00001/
              ├── PI/
              │   └── PI-2025-00001.pdf
              ├── contracts/
              │   └── contract-2025-001.pdf
              └── payment_receipts/        ← 新增
                  ├── deposit-receipt-001.jpg
                  ├── deposit-receipt-002.pdf
                  ├── progress-receipt-001.jpg
                  └── final-receipt-001.jpg
```

---

## 💾 **数据存储对比**

### 当前方案（Base64）
```json
{
  "id": "payment-1",
  "amount": 1000,
  "receipt_files": [
    "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBD..." // 6.7MB
  ]
}
```
**问题**: 数据库膨胀，查询慢

### 新方案（文件 ID 引用）
```json
{
  "id": "payment-1",
  "amount": 1000,
  "receipt_files": [
    "file-abc-123",
    "file-def-456"
  ]
}
```

**files 表**:
```json
{
  "id": "file-abc-123",
  "name": "deposit-receipt-001.jpg",
  "path": "ABC-Corp/Project-Alpha/orders/ORD-2025-00001/payment_receipts/deposit-receipt-001.jpg",
  "scope": "order",
  "ref_id": "order-id-xxx",
  "document_type": "payment_receipt",
  "size": 2048576,
  "type": "image/jpeg"
}
```

**优势**: 
- 数据库轻量
- 文件单独管理
- 支持 CDN
- 易于维护

---

## 🔍 **FileManager 集成**

### 在订单详情页显示凭证
```typescript
// 使用 FileManager 组件
<FileManager 
  scope="order"
  refId={orderId}
  documentTypes={['payment_receipt']}
  readOnly={false}
/>
```

### 按类型筛选
```
文档类型筛选：
- [x] 收款凭证 (payment_receipt)
- [ ] 形式发票 (pi)
- [ ] 采购订单 (po)
- [ ] 合同 (contract)
```

---

## ✅ **优势**

1. **统一管理**
   - 所有文件都在 files 表
   - 可以在 FileManager 中统一查看
   - 便于审计和追溯

2. **性能优化**
   - 文件不在数据库中
   - 查询速度快
   - 支持 CDN 加速

3. **扩展性好**
   - 可以添加文件版本
   - 可以设置访问权限
   - 可以实现文件分享

4. **符合最佳实践**
   - 文件存储和数据库分离
   - RESTful API 设计
   - 清晰的路径层次

---

## 🚀 **是否开始实施？**

现在可以开始实施这个方案，将收款凭证集成到您的网盘系统中。

优先级：
1. ⭐ Phase 1 & 2 - 路径生成 + 上传 API
2. ⭐ Phase 3 - 前端集成
3. Phase 4 - 文件查询（可以先用简单的实现）
4. Phase 5 - 测试

**准备好了就告诉我，我会开始实施！** 🎯
