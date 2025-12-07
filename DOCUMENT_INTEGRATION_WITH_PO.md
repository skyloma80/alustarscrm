# 📄 文档管理与采购订单联动方案

## 🎯 业务需求

**用户需求**：
> 销售订单关联了采购订单后，在销售订单的"文档管理"Tab中应该能看到关联的采购订单相关文档。

**业务逻辑**：
```
销售订单 → 关联采购订单
    ↓
采购订单有以下文档：
  - 供应商报价单
  - 采购合同/PO单据
  - 供应商确认书
  - 质检报告
  - 装箱单
  - 发票
    ↓
这些文档应该在销售订单的文档管理中可见 ✅
```

---

## 📊 当前状态分析

### 现有功能

#### 1. 销售订单 - 文档管理Tab
**文件**: `components/orders/document-manager-tab.tsx`

**当前显示**：
- ✅ 销售订单自身的文档（客户采购订单、合同等）
- ✅ 根据订单状态显示不同的文档要求
- ✅ 文档上传和查看功能
- ❌ **不显示关联采购订单的文档**

#### 2. 销售订单 - 采购管理Tab
**文件**: `components/orders/procurement-tab.tsx`

**当前功能**：
- ✅ 显示关联的采购订单列表
- ✅ 关联/解除关联采购订单
- ✅ 跳转到采购订单详情
- ❌ **不显示采购订单的文档**

#### 3. 采购订单自身
- ✅ 有独立的文档管理系统
- ✅ 文档存储在 `files` 表
- ✅ 文档路径包含采购订单信息

---

## 💡 解决方案设计

### 方案A：在文档管理Tab中增加"关联采购文档"区域（推荐）

**优势**：
- ✅ 统一的文档查看入口
- ✅ 符合用户直觉
- ✅ 便于文档齐套性检查

**UI设计**：
```
文档管理 Tab
├─ 销售订单文档（现有）
│  ├─ 客户采购订单 ✓
│  ├─ 销售合同 ✓
│  └─ ...
│
└─ 关联采购订单文档（新增） 🆕
   ├─ PO-2025-00001（采购订单1）
   │  ├─ 供应商报价单
   │  ├─ 采购合同
   │  └─ 质检报告
   │
   └─ PO-2025-00002（采购订单2）
      ├─ 供应商报价单
      └─ 装箱单
```

**实现步骤**：

1. **修改文档管理API**
```typescript
// app/api/orders/[id]/documents/requirements/route.ts

// 添加查询关联采购订单的文档
const { data: linkedPOs } = await supabase
  .from('purchase_orders')
  .select(`
    id,
    po_number,
    suppliers(name)
  `)
  .eq('sales_order_id', orderId)

// 查询每个采购订单的文档
const poDocuments = []
for (const po of linkedPOs) {
  const { data: files } = await supabase
    .from('files')
    .select('*')
    .or(`scope.eq.purchase_order,path.ilike.%${po.po_number}%`)
    .order('created_at', { ascending: false })
  
  poDocuments.push({
    po_id: po.id,
    po_number: po.po_number,
    supplier_name: po.suppliers?.name,
    documents: files || []
  })
}

// 返回数据包含采购订单文档
return {
  requirements_by_status: {...},
  status_completion: {...},
  linked_po_documents: poDocuments  // 🆕 新增字段
}
```

2. **更新文档管理组件**
```typescript
// components/orders/document-manager-tab.tsx

interface LinkedPODocuments {
  po_id: string
  po_number: string
  supplier_name: string
  documents: Array<{
    id: string
    file_name: string
    path: string
    file_size?: number
    uploaded_at: string
  }>
}

// 添加状态
const [linkedPODocs, setLinkedPODocs] = useState<LinkedPODocuments[]>([])

// 在fetchDocumentRequirements中获取数据
const data = await response.json()
setLinkedPODocs(data.linked_po_documents || [])

// UI渲染
{linkedPODocs.length > 0 && (
  <Card className="mt-6">
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        <ShoppingCart className="h-5 w-5" />
        关联采购订单文档
      </CardTitle>
      <CardDescription>
        查看关联采购订单的相关文档
      </CardDescription>
    </CardHeader>
    <CardContent>
      <Accordion type="single" collapsible>
        {linkedPODocs.map(po => (
          <AccordionItem key={po.po_id} value={po.po_id}>
            <AccordionTrigger>
              <div className="flex items-center justify-between w-full pr-4">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{po.po_number}</Badge>
                  <span className="text-sm text-gray-600">
                    {po.supplier_name}
                  </span>
                </div>
                <Badge>
                  {po.documents.length} 个文档
                </Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2 pl-4">
                {po.documents.map(doc => (
                  <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="font-medium">{doc.file_name}</p>
                        <p className="text-xs text-gray-500">
                          {format(new Date(doc.uploaded_at), 'yyyy-MM-dd HH:mm')}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleViewPODocument(doc)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownloadPODocument(doc)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                
                {po.documents.length === 0 && (
                  <div className="text-center py-4 text-gray-500">
                    该采购订单暂无文档
                  </div>
                )}
                
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => router.push(`/purchase-orders/${po.po_id}`)}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  查看采购订单详情
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </CardContent>
  </Card>
)}
```

---

### 方案B：在采购管理Tab中增加文档预览

**优势**：
- ✅ 采购和文档紧密相关
- ✅ 不影响现有文档管理结构

**缺点**：
- ❌ 文档分散在两个Tab
- ❌ 用户可能找不到

---

## 🔄 推荐实施方案A

### 实施步骤

#### 1. 修改API（优先级：高）
**文件**: `app/api/orders/[id]/documents/requirements/route.ts`

添加关联采购订单文档查询逻辑。

#### 2. 更新组件（优先级：高）
**文件**: `components/orders/document-manager-tab.tsx`

添加"关联采购订单文档"展示区域。

#### 3. 文档查看/下载（优先级：中）
复用现有的文档查看和下载功能。

#### 4. 权限控制（优先级：中）
确保用户有权限查看关联的采购订单文档。

---

## 📊 数据流设计

```
用户访问销售订单文档管理Tab
    ↓
GET /api/orders/{id}/documents/requirements
    ↓
查询销售订单文档要求（现有）
    ↓
查询关联的采购订单 (purchase_orders.sales_order_id = order_id)
    ↓
查询每个采购订单的文档 (files表)
    ↓
返回：
  {
    requirements_by_status: {...},    // 现有
    status_completion: {...},         // 现有
    linked_po_documents: [            // 新增
      {
        po_id: "uuid",
        po_number: "PO-2025-00001",
        supplier_name: "供应商A",
        documents: [...]
      }
    ]
  }
    ↓
前端渲染两个区域：
  1. 销售订单文档（现有）
  2. 关联采购订单文档（新增）
```

---

## 🎨 UI 效果预期

```
┌─────────────────────────────────────────────┐
│ 文档管理                                    │
├─────────────────────────────────────────────┤
│                                              │
│ 【销售订单文档】                             │
│ ▼ draft - 草稿                              │
│   □ 客户采购订单（必需）      [上传]        │
│                                              │
│ ▼ confirmed - 已确认                        │
│   ✓ 客户正式采购订单（必需）  [查看]        │
│   □ 销售合同（必需）          [上传]        │
│                                              │
├─────────────────────────────────────────────┤
│                                              │
│ 【关联采购订单文档】🆕                       │
│                                              │
│ ▼ PO-2025-00001 (供应商A)    [3个文档]     │
│   📄 供应商报价单.pdf         [查看][下载]  │
│   📄 采购合同.pdf             [查看][下载]  │
│   📄 质检报告.pdf             [查看][下载]  │
│   [查看采购订单详情 →]                      │
│                                              │
│ ▼ PO-2025-00002 (供应商B)    [1个文档]     │
│   📄 装箱单.xlsx              [查看][下载]  │
│   [查看采购订单详情 →]                      │
│                                              │
└─────────────────────────────────────────────┘
```

---

## ✅ 优势总结

1. **统一视图**：所有相关文档集中在一个页面
2. **便于审核**：文档齐套性一目了然
3. **提高效率**：无需在多个页面间切换
4. **符合直觉**：用户期望的业务逻辑
5. **扩展性好**：未来可以添加更多关联文档（如发货单、报关文件等）

---

## 🚀 实施计划

### 阶段1：核心功能（预计1-2小时）
- [ ] 修改API，添加关联采购订单文档查询
- [ ] 更新前端组件，显示关联文档
- [ ] 基本的查看和下载功能

### 阶段2：增强功能（预计1小时）
- [ ] 文档分类和筛选
- [ ] 文档预览功能
- [ ] 批量下载

### 阶段3：体验优化（预计30分钟）
- [ ] 加载状态和错误处理
- [ ] 空状态提示
- [ ] 文档统计信息

---

## 🎯 验收标准

1. ✅ 销售订单关联采购订单后，文档管理Tab能显示采购订单文档
2. ✅ 文档按采购订单分组显示，显示供应商名称
3. ✅ 每个文档可以查看和下载
4. ✅ 可以快速跳转到对应的采购订单详情页
5. ✅ 如果没有关联采购订单，不显示该区域
6. ✅ 如果采购订单没有文档，显示友好提示

---

**状态**: ⏳ 待实施  
**优先级**: ⭐⭐⭐⭐ 高  
**预计工作量**: 2-3 小时  
**业务价值**: 极大提升文档管理效率
