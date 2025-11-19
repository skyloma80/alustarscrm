# 智能报价系统 - 快速测试清单

## ✅ 测试前准备

### 1. 确认数据库迁移
```bash
# 查看迁移状态
supabase db reset --yes

# 验证新表是否存在
# 在Supabase SQL Editor中执行:
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'rfq_quotations',
    'rfq_quotation_items', 
    'rfq_product_selections',
    'quotation_drafts'
  );
```

### 2. 启动开发服务器
```bash
npm run dev
# 访问 http://localhost:3000
```

---

## 🧪 测试场景

### 场景1: 混合采购 - AI推荐应用

**步骤**:
1. [ ] 访问 `/rfqs` 页面
2. [ ] 创建新RFQ或选择现有RFQ
3. [ ] 确保有2个以上供应商报价
4. [ ] 点击 "比价分析" 或访问 `/rfqs/[id]/comparison`
5. [ ] 点击 **"AI智能分析"** 按钮
6. [ ] 等待AI分析完成（约5-10秒）
7. [ ] 查看AI推荐结果：
   - [ ] 显示产品级推荐
   - [ ] 显示成本分析
   - [ ] 显示节省金额
8. [ ] 点击 **"一键应用AI推荐方案（混合采购）"** 按钮
9. [ ] 验证成功提示：`成功保存X个产品的供应商选择`

**验证数据库**:
```sql
-- 检查产品选择是否保存
SELECT * FROM rfq_product_selections WHERE rfq_id = 'YOUR_RFQ_ID';

-- 检查成本是否同步到产品表
SELECT 
  product_id,
  selected_supplier_id,
  estimated_cost,
  cost_source,
  cost_notes
FROM products_projects 
WHERE project_id = 'YOUR_PROJECT_ID';
```

**预期结果**:
- ✅ `rfq_product_selections` 表有新记录
- ✅ `products_projects` 表的成本字段已更新
- ✅ `cost_source = 'rfq_quotation'`
- ✅ `cost_notes` 包含 "AI推荐"

---

### 场景2: 报价草稿自动保存

**步骤**:
1. [ ] 访问 `/quotations/new?project_id=YOUR_PROJECT_ID`
2. [ ] 页面加载后观察是否有草稿加载提示
3. [ ] 添加1个产品到报价
4. [ ] 观察页面底部的保存状态指示器
5. [ ] **等待2秒**，应自动保存
6. [ ] 查看保存状态：
   - [ ] 显示 "自动保存中..." (loading)
   - [ ] 显示 "✓ 上次保存: HH:MM:SS"
7. [ ] 修改备注或条款
8. [ ] **等待2秒**，再次自动保存
9. [ ] **刷新页面**
10. [ ] 验证数据是否恢复：
    - [ ] 产品列表保留
    - [ ] 备注保留
    - [ ] 条款保留
    - [ ] 显示 "草稿已加载" 提示

**验证数据库**:
```sql
-- 检查草稿是否保存
SELECT 
  id,
  project_id,
  quotation_data,
  draft_name,
  updated_at
FROM quotation_drafts 
WHERE project_id = 'YOUR_PROJECT_ID'
ORDER BY updated_at DESC
LIMIT 1;
```

**预期结果**:
- ✅ 数据变化2秒后自动保存
- ✅ 每30秒定时自动保存
- ✅ 刷新页面后数据恢复
- ✅ `quotation_data` 包含完整的报价信息

---

### 场景3: 完整工作流测试

**步骤**:
1. [ ] **创建RFQ**: 添加产品，发送给3个供应商
2. [ ] **供应商报价**: 手动在数据库添加测试报价
3. [ ] **AI比价**: 进入比价页面，点击AI分析
4. [ ] **应用推荐**: 点击"一键应用AI推荐方案"
5. [ ] **验证成本**: 检查products_projects表
6. [ ] **创建报价**: 访问 `/quotations/new?project_id=XXX`
7. [ ] **添加产品**: 产品应显示正确的成本
8. [ ] **观察自动保存**: 页面底部显示保存状态
9. [ ] **刷新测试**: 刷新页面，数据恢复
10. [ ] **正式保存**: 点击"Save as Draft"或"Save & Send"

**预期结果**:
- ✅ 整个流程顺畅无错误
- ✅ 成本数据正确传递
- ✅ 自动保存功能正常
- ✅ 数据不丢失

---

## 🐛 常见问题排查

### 问题1: AI分析按钮点击无反应
**检查**:
- [ ] 是否有2个以上供应商报价？
- [ ] 打开浏览器控制台查看错误信息
- [ ] 检查 `/api/rfqs/[id]/analyze-quotations` API是否正常

### 问题2: 应用推荐失败
**检查**:
- [ ] AI分析是否完成？
- [ ] 浏览器控制台是否有错误？
- [ ] 检查 `/api/rfqs/[id]/save-selections` API响应

### 问题3: 自动保存不工作
**检查**:
- [ ] 是否选择了项目？(`project_id`)
- [ ] 是否添加了产品？
- [ ] 浏览器控制台是否有错误？
- [ ] 检查 `/api/quotations/drafts` API是否正常

### 问题4: 草稿不加载
**检查**:
- [ ] URL是否包含 `project_id` 参数？
- [ ] 是否之前保存过草稿？
- [ ] 检查数据库 `quotation_drafts` 表
- [ ] 浏览器控制台查看网络请求

---

## 📊 测试数据准备

### 快速创建测试数据

```sql
-- 1. 创建测试RFQ (如果没有)
-- 请使用UI或现有API创建

-- 2. 添加测试供应商报价
INSERT INTO rfq_quotations (
  rfq_id,
  supplier_id,
  quotation_number,
  currency,
  total_amount,
  status
) VALUES 
  ('YOUR_RFQ_ID', 'SUPPLIER_A_ID', 'QT-A-001', 'USD', 1500, 'received'),
  ('YOUR_RFQ_ID', 'SUPPLIER_B_ID', 'QT-B-001', 'USD', 1600, 'received'),
  ('YOUR_RFQ_ID', 'SUPPLIER_C_ID', 'QT-C-001', 'USD', 1450, 'received');

-- 3. 添加报价明细项
-- (根据实际产品ID添加)
```

---

## ✅ 测试通过标准

### 混合采购功能
- [ ] AI分析正常运行，返回推荐
- [ ] 一键应用成功，显示成功提示
- [ ] 数据正确保存到 `rfq_product_selections`
- [ ] 成本自动同步到 `products_projects`

### 报价草稿功能
- [ ] 进入页面自动加载草稿（如果有）
- [ ] 数据变化2秒后自动保存
- [ ] 每30秒定时自动保存
- [ ] 保存状态实时显示（loading → 保存时间）
- [ ] 刷新页面数据恢复

### 整体集成
- [ ] RFQ → AI分析 → 应用推荐 → 报价创建 流程顺畅
- [ ] 成本数据正确传递
- [ ] 无JS错误
- [ ] 无数据库错误

---

## 🎯 快速验证命令

```bash
# 1. 检查API健康状态
curl http://localhost:3000/api/rfqs/[RFQ_ID]/selections

# 2. 检查草稿API
curl http://localhost:3000/api/quotations/drafts?project_id=[PROJECT_ID]

# 3. 查看数据库表
# 在Supabase SQL Editor中执行:
SELECT COUNT(*) as count, 'rfq_quotations' as table_name FROM rfq_quotations
UNION ALL
SELECT COUNT(*), 'rfq_quotation_items' FROM rfq_quotation_items
UNION ALL
SELECT COUNT(*), 'rfq_product_selections' FROM rfq_product_selections
UNION ALL
SELECT COUNT(*), 'quotation_drafts' FROM quotation_drafts;
```

---

## 📝 测试报告模板

```markdown
# 测试报告

**测试日期**: YYYY-MM-DD  
**测试人员**: [Your Name]  
**环境**: Development / Staging / Production

## 测试结果

### 混合采购功能
- [ ] ✅ / ❌ - AI智能分析
- [ ] ✅ / ❌ - 一键应用推荐
- [ ] ✅ / ❌ - 数据保存
- [ ] ✅ / ❌ - 成本同步

### 报价草稿功能
- [ ] ✅ / ❌ - 草稿加载
- [ ] ✅ / ❌ - 自动保存（2秒）
- [ ] ✅ / ❌ - 定时保存（30秒）
- [ ] ✅ / ❌ - 数据恢复

### 发现的问题
1. [描述问题]
2. [描述问题]

### 建议
1. [改进建议]
2. [改进建议]
```

---

完成以上测试后，智能报价系统即可投入使用！🚀
