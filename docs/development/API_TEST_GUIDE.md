# 混合采购API测试指南

## API 1: 保存产品供应商选择

**端点**: `POST /api/rfqs/[rfq_id]/save-selections`

**请求示例**:
```json
{
  "selections": [
    {
      "product_id": "prod_001",
      "quotation_id": "quot_A_001",
      "quotation_item_id": "quot_item_A_001",
      "supplier_id": "supplier_A",
      "unit_price": 480,
      "currency": "USD",
      "selection_reason": "best_price",
      "selection_notes": "价格最低，节省$20"
    },
    {
      "product_id": "prod_002",
      "quotation_id": "quot_B_001",
      "quotation_item_id": "quot_item_B_001",
      "supplier_id": "supplier_B",
      "unit_price": 780,
      "currency": "USD",
      "selection_reason": "best_price",
      "selection_notes": "价格最低，节省$70"
    }
  ]
}
```

**预期响应**:
```json
{
  "success": true,
  "message": "成功保存2个产品的供应商选择",
  "data": [...],
  "rfq": {
    "id": "rfq_001",
    "rfq_number": "RFQ-2024-001",
    "project_id": "proj_001"
  }
}
```

**触发器验证**:
保存后，自动检查`products_projects`表：
```sql
SELECT 
  product_id,
  selected_supplier_id,
  estimated_cost,
  cost_source,
  cost_notes
FROM products_projects
WHERE project_id = 'proj_001'
  AND product_id IN ('prod_001', 'prod_002');
```

---

## API 2: 获取已保存的选择

**端点**: `GET /api/rfqs/[rfq_id]/selections`

**预期响应**:
```json
{
  "success": true,
  "rfq_id": "rfq_001",
  "selections": [
    {
      "id": "sel_001",
      "product_id": "prod_001",
      "product_name": "伺服电机",
      "product_sku": "SKU-001",
      "selected_supplier_id": "supplier_A",
      "supplier_name": "供应商A",
      "unit_price": 480,
      "currency": "USD",
      "selection_reason": "best_price",
      "selected_at": "2024-11-19T00:00:00Z"
    }
  ],
  "stats": {
    "total_products": 2,
    "unique_suppliers": 2,
    "total_value": 1260,
    "currency": "USD"
  }
}
```

---

## 测试流程

### 步骤1: 准备测试数据

需要先创建：
1. RFQ记录
2. 供应商报价（rfq_quotations）
3. 报价明细（rfq_quotation_items）

### 步骤2: 调用保存API

使用Postman或curl：
```bash
curl -X POST http://localhost:3000/api/rfqs/YOUR_RFQ_ID/save-selections \
  -H "Content-Type: application/json" \
  -d '{
    "selections": [...]
  }'
```

### 步骤3: 验证触发器

检查`products_projects`表是否自动更新。

### 步骤4: 调用获取API

```bash
curl http://localhost:3000/api/rfqs/YOUR_RFQ_ID/selections
```

---

## 下一步

完成后端API后，继续实现前端UI：
- RFQ比价页面添加产品级别选择
- AI推荐快捷应用按钮
- 选择摘要组件
