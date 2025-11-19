# 智能报价系统实施指南

> **创建时间**: 2024-11-19  
> **状态**: 实施中

---

## 🎯 实施优先级

### P0 - 必须实现（第1-2周）
1. ✅ 数据库迁移
2. ⏳ 混合采购功能（RFQ比价页面）
3. ⏳ 报价草稿自动保存
4. ⏳ 成本数据同步到报价页面

### P1 - 重要功能（第3-4周）
5. ⏳ 贸易条款费用计算
6. ⏳ 服务商询价系统

### P2 - 增强功能（第5-6周）
7. ⏳ AI辅助定价
8. ⏳ AI产品推荐

---

## 📋 第1步：数据库迁移

### 1.1 执行迁移脚本

**方式1：使用Supabase Dashboard**
```
1. 打开 https://supabase.com/dashboard
2. 选择项目
3. 进入 SQL Editor
4. 复制 supabase/migrations/22_quotation_costing_system.sql 内容
5. 执行
```

**方式2：使用本地Supabase CLI**
```bash
# 确保Supabase CLI已安装
supabase db push

# 或者直接执行SQL
psql -h [host] -U postgres -d wedocrm -f supabase/migrations/22_quotation_costing_system.sql
```

### 1.2 验证迁移成功

执行以下SQL验证：

```sql
-- 检查新增的表
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'quotation_drafts',
    'quotation_service_inquiries',
    'quotation_cost_allocations',
    'rfq_product_selections'
  );

-- 检查products_projects表的新字段
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'products_projects' 
  AND column_name IN (
    'selected_quotation_item_id',
    'selected_supplier_id',
    'rfq_id',
    'estimated_cost',
    'cost_source'
  );

-- 检查触发器
SELECT trigger_name, event_manipulation, event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'trigger_sync_cost_from_selection';
```

**预期结果**：
- ✅ 4个新表已创建
- ✅ products_projects有5个新字段
- ✅ 触发器已创建

---

## 📋 第2步：混合采购功能实现

### 2.1 后端API

#### API 1: 保存产品供应商选择

**文件**: `app/api/rfqs/[id]/save-selections/route.ts` (新建)

**实现要点**：
- 批量upsert到`rfq_product_selections`表
- 使用`onConflict: 'rfq_id,product_id'`处理重复
- 触发器自动同步到`products_projects`

**参考文档**: `RFQ_MIXED_PROCUREMENT_DESIGN.md` (第114-170行)

#### API 2: 获取已保存的选择

**文件**: `app/api/rfqs/[id]/selections/route.ts` (新建)

**实现要点**：
- 查询`rfq_product_selections`表
- JOIN supplier和product信息
- 返回格式化的选择列表

**参考文档**: `RFQ_MIXED_PROCUREMENT_DESIGN.md` (第172-195行)

### 2.2 前端UI

#### 修改RFQ比价页面

**文件**: `app/rfqs/[id]/comparison/page.tsx` (修改)

**新增功能**：
1. **产品级别供应商选择下拉框**
   - 每行产品添加Select组件
   - 选项：各供应商的报价

2. **AI推荐快捷应用按钮**
   - "应用AI推荐方案"按钮
   - 一键填充AI推荐的最优选择

3. **选择摘要组件**
   - 显示已选择的供应商
   - 保存按钮
   - 生成采购计划按钮

**UI参考**: `RFQ_MIXED_PROCUREMENT_DESIGN.md` (第234-340行)

---

## 📋 第3步：报价草稿自动保存

### 3.1 后端API

#### API 1: 自动保存草稿

**文件**: `app/api/quotations/drafts/route.ts` (新建)

```typescript
// POST /api/quotations/drafts
// 创建或更新草稿
{
  project_id: string;
  customer_id: string;
  draft_data: object;  // 完整表单状态
  incoterm: string;
  // ...其他字段
}
```

#### API 2: 加载草稿

**文件**: `app/api/quotations/drafts/[projectId]/route.ts` (新建)

```typescript
// GET /api/quotations/drafts/[projectId]
// 获取项目的最新草稿
```

### 3.2 前端实现

#### 修改报价页面

**文件**: `app/quotations/new/page.tsx` (修改)

**新增功能**：
1. **自动保存Hook**
   ```typescript
   const { saveStatus } = useAutoSave({
     data: formData,
     onSave: saveDraft,
     debounceMs: 2000
   });
   ```

2. **加载草稿**
   - 页面加载时检查是否有草稿
   - 显示"恢复草稿"提示

3. **保存状态指示**
   - "已保存"、"保存中..."、"未保存"

**参考文档**: `QUOTATION_TRADE_TERMS_COSTING.md` (第403-472行)

---

## 📋 第4步：成本数据同步到报价页面

### 4.1 后端API

#### API: 获取项目产品成本

**文件**: `app/api/quotations/[projectId]/product-costs/route.ts` (新建)

```typescript
// GET /api/quotations/[projectId]/product-costs
// 从products_projects获取混合采购后的成本
```

### 4.2 前端实现

#### 修改报价页面

**文件**: `app/quotations/new/page.tsx` (修改)

**显示成本信息**：
```typescript
{products.map(product => (
  <tr key={product.id}>
    <td>{product.name}</td>
    <td>
      <Badge>成本: ${product.estimated_cost}</Badge>
      <span className="text-sm">
        (供应商: {product.supplier_name})
      </span>
    </td>
    <td>
      <Input 
        type="number" 
        value={product.selling_price}
        min={product.estimated_cost}  // 不能低于成本
      />
    </td>
    <td>
      {calculateMargin(product)}
    </td>
  </tr>
))}
```

---

## 🔍 开发检查清单

### 数据库迁移
- [ ] 迁移脚本已执行
- [ ] 新表已创建
- [ ] 新字段已添加
- [ ] 触发器工作正常

### 混合采购功能
- [ ] POST /api/rfqs/[id]/save-selections 已实现
- [ ] GET /api/rfqs/[id]/selections 已实现
- [ ] 比价页面UI已更新
- [ ] 产品级别选择功能测试通过
- [ ] 触发器自动同步验证

### 报价草稿
- [ ] POST /api/quotations/drafts 已实现
- [ ] GET /api/quotations/drafts/[projectId] 已实现
- [ ] 自动保存Hook已实现
- [ ] 防抖功能测试通过
- [ ] 草稿恢复功能测试通过

### 成本数据同步
- [ ] GET /api/quotations/[projectId]/product-costs 已实现
- [ ] 报价页面显示成本信息
- [ ] 成本来源清晰标注
- [ ] 利润率自动计算

---

## 🧪 测试场景

### 场景1：混合采购流程

```
1. 创建RFQ并发送给3家供应商
2. 3家供应商提交报价
3. 进入比价页面，点击"AI智能分析"
4. AI推荐混合采购方案（产品A选供应商A，产品B选供应商B）
5. 点击"应用AI推荐"
6. 点击"保存选择"
7. 验证：products_projects表中成本已更新
8. 进入报价页面
9. 验证：显示来自不同供应商的成本
```

### 场景2：报价草稿

```
1. 进入新建报价页面
2. 填写部分信息（客户、产品、数量）
3. 等待2秒，验证自动保存
4. 刷新页面
5. 验证：显示"恢复草稿"提示
6. 点击恢复
7. 验证：表单数据已恢复
```

### 场景3：成本到报价

```
1. 完成混合采购选择
2. 进入报价页面
3. 验证：产品A显示供应商A的成本
4. 验证：产品B显示供应商B的成本
5. 输入售价
6. 验证：自动计算利润率
7. 验证：不能输入低于成本的价格
```

---

## 📞 遇到问题

### 数据库迁移失败
- 检查表是否已存在（使用IF NOT EXISTS）
- 检查外键约束（相关表是否存在）
- 查看错误日志

### 触发器不工作
```sql
-- 手动测试触发器
INSERT INTO rfq_product_selections (
  rfq_id, product_id, selected_supplier_id, 
  selected_quotation_item_id, unit_price
) VALUES (...);

-- 检查products_projects是否更新
SELECT * FROM products_projects 
WHERE product_id = 'xxx';
```

### API调用失败
- 检查Supabase客户端配置
- 检查RLS策略
- 查看Network面板和Console日志

---

## 📚 参考文档

| 功能 | 主要参考 |
|------|---------|
| 混合采购 | `RFQ_MIXED_PROCUREMENT_DESIGN.md` |
| 报价草稿 | `QUOTATION_TRADE_TERMS_COSTING.md` |
| 整体架构 | `QUOTATION_COMPLETE_SOLUTION.md` |
| 数据库 | `22_quotation_costing_system.sql` |

---

**版本**: v1.0  
**创建时间**: 2024-11-19  
**当前阶段**: 第1步 - 数据库迁移
