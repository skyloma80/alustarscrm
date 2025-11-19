# 数据库种子数据说明

## 📋 种子文件列表

### 基础数据（按顺序执行）

| 文件 | 说明 | 依赖 |
|------|------|------|
| `00_user.sql` | 测试用户数据 | - |
| `01_config_data.sql` | 系统配置数据（贸易条款、付款方式等） | - |
| `02_suppliers_data.sql` | 供应商数据 | - |
| `03_customers_data.sql` | 客户数据 | - |
| `04_products_data.sql` | 产品数据（6个产品） ⭐ | 02, 03 |
| `05_ai_agents_data.sql` | AI Agent配置 | - |
| `06_projects_data.sql` | 项目数据 | 03 |
| `07_system_settings_data.sql` | 系统设置 | - |
| `08_ai_agents_data.sql` | RFQ分析AI Agent | - |
| `09_ports_data.sql` | 港口数据 | - |
| `10_service_providers_data.sql` | 服务商数据 | - |
| `11_rfq_test_data.sql` | RFQ测试数据（用于E2E测试） ⭐ | 02, 04, 06 |

⭐ = 新增或更新的文件

---

## 🆕 新增测试数据详情

### 1. 产品数据扩展 (`04_products_data.sql`)

**新增产品**（总共6个）：

| SKU | 产品名称 | 类别 | 用途 |
|-----|---------|------|------|
| ELE-001 | PCB板 | 电子 | RFQ测试 |
| TEX-001 | 棉布 | 纺织 | RFQ测试 |
| ELE-002 | LED灯模块 | 电子 | 扩展测试 |
| ELE-003 | 电源适配器 | 电子 | 扩展测试 |
| TEX-002 | 涤纶面料 | 纺织 | 扩展测试 |
| TEX-003 | 真丝混纺 | 纺织 | 扩展测试 |

**特点**：
- ✅ 完整的字段数据（价格、规格、HS编码等）
- ✅ AI分析结果预填充
- ✅ 覆盖电子和纺织两大类别

---

### 2. RFQ测试数据 (`11_rfq_test_data.sql`) ⭐

#### 📋 RFQ基本信息

- **RFQ编号**: RFQ-TEST-2024-001
- **标题**: 电子元件采购询价 - 测试数据
- **产品数**: 2个（PCB板 + 棉布）
- **供应商报价数**: 3家

#### 💰 价格对比（混合采购场景）

**产品1: PCB板（1000 PCS）**
| 供应商 | 单价 | 总价 | 说明 |
|--------|------|------|------|
| 供应商A | $9.00 | $9,000 | ✅ 最低价 |
| 供应商B | $10.00 | $10,000 | 中等价格 |
| 供应商C | $11.00 | $11,000 | 最高价 |

**产品2: 棉布（2000 M）**
| 供应商 | 单价 | 总价 | 说明 |
|--------|------|------|------|
| 供应商A | $8.50 | $17,000 | 最高价 |
| 供应商B | $7.00 | $14,000 | ✅ 最低价 |
| 供应商C | $8.25 | $16,500 | 中等价格 |

#### 🎯 AI推荐混合采购方案

```
✅ 最优方案（混合采购）:
  - PCB板 → 供应商A ($9,000)
  - 棉布 → 供应商B ($14,000)
  总计: $23,000

❌ 单一供应商对比:
  - 全部选供应商A: $26,000 (+$3,000)
  - 全部选供应商B: $24,000 (+$1,000)  
  - 全部选供应商C: $27,500 (+$4,500)

💡 节省金额: $1,000 (4.17%)
```

#### 🧪 测试用途

这套数据专门设计用于测试：

1. **AI智能分析**
   - 测试AI能否正确分析价格
   - 测试AI能否识别混合采购机会
   - 测试AI推荐算法准确性

2. **混合采购功能**
   - 测试一键应用AI推荐
   - 测试产品级供应商选择
   - 测试选择数据保存

3. **成本自动同步**
   - 测试触发器自动更新成本
   - 测试products_projects表同步
   - 测试cost_source字段标记

4. **E2E自动化测试**
   - 提供稳定的测试数据
   - 支持可重复的测试场景
   - 验证完整业务流程

---

## 🚀 快速导入测试数据

### 方法1: 使用npm脚本（推荐）

```bash
npm run seed:test
```

### 方法2: 手动执行SQL文件

```bash
# 导入产品数据
supabase db execute --file supabase/seeds/04_products_data.sql

# 导入RFQ测试数据
supabase db execute --file supabase/seeds/11_rfq_test_data.sql
```

### 方法3: 使用批处理脚本

```bash
scripts\seed-test-data.bat
```

---

## 📊 数据验证

导入后可以运行以下查询验证数据：

```sql
-- 查看产品数量
SELECT COUNT(*) as product_count FROM products;
-- 应该返回至少 6

-- 查看RFQ测试数据
SELECT * FROM rfqs WHERE id = 'rfq_test_001';

-- 查看供应商报价
SELECT 
  s.name as supplier,
  rq.total_amount,
  rq.quotation_number
FROM rfq_quotations rq
JOIN suppliers s ON s.id = rq.supplier_id
WHERE rq.rfq_id = 'rfq_test_001';

-- 查看报价明细
SELECT 
  s.name as supplier,
  rqi.product_name,
  rqi.unit_price,
  rqi.total_price
FROM rfq_quotation_items rqi
JOIN rfq_quotations rq ON rq.id = rqi.quotation_id
JOIN suppliers s ON s.id = rq.supplier_id
WHERE rq.rfq_id = 'rfq_test_001'
ORDER BY rqi.product_name, rqi.unit_price;
```

---

## 🎯 测试场景示例

### 场景1: AI智能分析测试

1. 访问: `http://localhost:3000/rfqs/rfq_test_001/comparison`
2. 点击: **AI智能分析**
3. 验证: AI应该推荐混合采购方案
   - PCB板选供应商A ($9)
   - 棉布选供应商B ($7)

### 场景2: 一键应用AI推荐

1. 在AI分析结果页面
2. 点击: **一键应用AI推荐方案**
3. 验证: 显示成功提示
4. 检查数据库:
   ```sql
   SELECT * FROM rfq_product_selections 
   WHERE rfq_id = 'rfq_test_001';
   ```

### 场景3: E2E自动化测试

```bash
# 1. 导入测试数据
npm run seed:test

# 2. 运行E2E测试
npm run test:e2e
```

---

## ⚠️ 注意事项

1. **数据依赖关系**
   - RFQ测试数据依赖产品、供应商、项目数据
   - 确保按顺序导入基础数据

2. **重复执行**
   - 所有INSERT语句使用`ON CONFLICT DO NOTHING`
   - 可以安全地重复执行

3. **测试用户**
   - 需要先创建测试用户（admin@wedomarex.com）
   - 或运行: `npm run user:setup-admin`

4. **清理数据**
   - RFQ测试数据文件开头有注释的DELETE语句
   - 需要清理时取消注释并执行

---

## 📞 技术支持

如有问题，请参考：
- 📖 [E2E测试指南](../../tests/README.md)
- 📖 [快速测试清单](../../docs/development/QUICK_TEST_CHECKLIST.md)
- 📖 [实施完成总结](../../docs/development/IMPLEMENTATION_COMPLETE_SUMMARY.md)

---

**祝测试顺利！** 🚀
