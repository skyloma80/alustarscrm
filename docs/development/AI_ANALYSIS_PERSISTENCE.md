# AI分析结果持久化功能

## 📋 概述

AI分析结果现在会自动保存到数据库中，避免重复调用AI API，提升用户体验并降低成本。

## 🎯 功能特点

### 1. 自动保存
- AI分析完成后自动保存到 `rfq_records.ai_analysis` 字段
- 同时记录分析时间到 `rfq_records.ai_analyzed_at` 字段
- 包含元数据（模型、版本、报价数量等）

### 2. 自动加载
- 用户进入比价页面时自动检查是否有已保存的分析
- 如果有，自动展开显示AI建议
- 无需重新点击"AI智能分析"按钮

### 3. 支持重新分析
- 按钮文本动态显示：
  - 无分析结果：显示"AI 智能分析"
  - 有分析结果：显示"重新分析"
- 允许用户在报价变更后重新分析

### 4. 显示分析时间
- AI建议卡片右上角显示分析时间
- 帮助用户判断分析结果是否需要更新

## 🗄️ 数据库设计

### 新增字段

#### rfq_records 表
```sql
-- AI分析结果（JSON格式）
ai_analysis JSONB

-- AI分析时间
ai_analyzed_at TIMESTAMPTZ
```

### JSON结构

```json
{
  "overall_recommendation": {
    "best_supplier_id": "sup-001",
    "best_supplier_name": "供应商A",
    "reason": "综合评估最优"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "best_supplier_id": "sup-001",
      "best_supplier_name": "供应商A",
      "unit_price": 100.00,
      "reason": "价格最优",
      "alternatives": [...]
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 85000.00,
    "single_supplier_min_total": 100000.00,
    "savings": 15000.00,
    "savings_percentage": 15.0
  },
  "risk_assessment": {
    "multi_supplier_complexity": "中等复杂度",
    "recommendation": "建议采用混合采购方案"
  },
  "analysis_metadata": {
    "model": "deepseek-chat",
    "temperature": 0.3,
    "analyzed_at": "2025-11-17T10:00:00Z",
    "version": "v1.0",
    "quotations_count": 3
  }
}
```

### 索引

```sql
-- 查询有AI分析的RFQ
CREATE INDEX idx_rfq_records_ai_analyzed 
ON rfq_records(ai_analyzed_at DESC) 
WHERE ai_analysis IS NOT NULL;
```

## 📁 涉及文件

### 1. 数据库迁移
**文件**: `/supabase/migrations/18_add_ai_analysis_to_rfq.sql`
- 添加 `ai_analysis` 和 `ai_analyzed_at` 字段
- 创建索引
- 添加注释和示例

### 2. 分析API
**文件**: `/app/api/rfqs/[id]/analyze-quotations/route.ts`

**修改内容**：
```typescript
// AI分析完成后保存到数据库
const analysisWithMetadata = {
  ...aiAnalysis,
  analysis_metadata: {
    model: process.env.AI_MODEL || 'deepseek-chat',
    analyzed_at: new Date().toISOString(),
    version: 'v1.0',
    quotations_count: recordsWithQuotations.length,
  }
};

await supabase
  .from('rfq_records')
  .update({
    ai_analysis: analysisWithMetadata,
    ai_analyzed_at: new Date().toISOString(),
  })
  .eq('id', id);
```

### 3. 比价页面
**文件**: `/app/rfqs/[id]/comparison/page.tsx`

**修改内容**：

#### 自动加载分析结果
```typescript
const loadComparisonData = async () => {
  const data = await fetch(`/api/rfqs/${params?.id}`);
  
  // 检查是否有已保存的AI分析结果
  if (data.ai_analysis) {
    console.log('✅ 发现已保存的AI分析结果，自动加载');
    setAiAnalysis(data.ai_analysis);
    setShowAnalysis(true);
  }
};
```

#### 按钮文本动态显示
```typescript
<Button onClick={handleAnalyzeWithAI}>
  <Sparkles />
  {aiAnalysis ? '重新分析' : 'AI 智能分析'}
</Button>
```

#### 显示分析时间
```typescript
{aiAnalysis.analysis_metadata?.analyzed_at && (
  <div className="text-xs text-slate-500">
    分析时间: {new Date(aiAnalysis.analysis_metadata.analyzed_at).toLocaleString('zh-CN')}
  </div>
)}
```

## 🔄 工作流程

### 首次分析
```
1. 用户进入比价页面
   ↓
2. 页面加载RFQ数据
   - ai_analysis = null
   - 不显示AI建议卡片
   ↓
3. 用户点击"AI 智能分析"
   ↓
4. 调用AI API分析
   ↓
5. 分析完成后：
   - 保存结果到 rfq_records.ai_analysis
   - 保存时间到 rfq_records.ai_analyzed_at
   - 前端显示分析结果
```

### 再次访问
```
1. 用户再次进入比价页面
   ↓
2. 页面加载RFQ数据
   - ai_analysis ≠ null
   - 自动显示AI建议卡片 ✨
   ↓
3. 用户可选择：
   ├─ 使用已有分析生成订单
   └─ 点击"重新分析"更新结果
```

### 重新分析
```
1. 报价信息变更
   ↓
2. 用户点击"重新分析"
   ↓
3. 调用AI API重新分析
   ↓
4. 更新数据库中的分析结果
   ↓
5. 前端显示新的分析结果
```

## 💡 优势

### 1. 降低成本
- ✅ 避免重复调用AI API
- ✅ 减少API调用费用
- ✅ 降低响应时间

### 2. 提升体验
- ✅ 页面加载时直接显示结果
- ✅ 无需等待AI分析
- ✅ 支持离线查看历史分析

### 3. 数据可追溯
- ✅ 记录分析时间
- ✅ 保留分析历史
- ✅ 方便审计和对比

## ⚠️ 注意事项

### 1. 数据一致性
- 报价变更后，旧的AI分析结果可能不准确
- 建议用户重新分析以获取最新建议
- 显示分析时间帮助用户判断

### 2. 存储空间
- AI分析结果为JSON格式，占用空间较小
- 单个分析结果约 2-5KB
- PostgreSQL JSONB类型高效存储

### 3. 错误处理
- 保存失败不影响前端显示
- 只记录错误日志，不中断流程
- 确保用户可以看到分析结果

## 🔧 维护建议

### 1. 定期清理
```sql
-- 清理6个月前的AI分析结果（可选）
UPDATE rfq_records 
SET ai_analysis = NULL, 
    ai_analyzed_at = NULL
WHERE ai_analyzed_at < NOW() - INTERVAL '6 months'
  AND status = 'Closed';
```

### 2. 性能监控
- 监控 `ai_analysis` 字段大小
- 检查索引使用情况
- 优化查询性能

### 3. 版本管理
- `analysis_metadata.version` 字段标识分析版本
- 未来可支持多版本对比
- 便于系统升级和兼容

## 📊 统计查询

### 查询有AI分析的RFQ
```sql
SELECT 
  rfq_number,
  status,
  ai_analyzed_at,
  ai_analysis->'cost_analysis'->>'savings' as savings
FROM rfq_records
WHERE ai_analysis IS NOT NULL
ORDER BY ai_analyzed_at DESC
LIMIT 10;
```

### 统计分析次数
```sql
SELECT 
  COUNT(*) as total_rfqs,
  COUNT(ai_analysis) as analyzed_rfqs,
  ROUND(COUNT(ai_analysis)::numeric / COUNT(*)::numeric * 100, 2) as analysis_rate
FROM rfq_records;
```

### 平均节省成本
```sql
SELECT 
  AVG((ai_analysis->'cost_analysis'->>'savings')::numeric) as avg_savings,
  AVG((ai_analysis->'cost_analysis'->>'savings_percentage')::numeric) as avg_savings_percentage
FROM rfq_records
WHERE ai_analysis IS NOT NULL;
```

## 🚀 未来优化

1. **分析历史**：保留多个版本的分析结果
2. **对比功能**：对比不同时间的分析差异
3. **智能提醒**：报价变更时提示重新分析
4. **批量分析**：支持批量分析多个RFQ
5. **自动分析**：报价提交后自动触发分析

## 🔗 相关文件

- 数据库迁移：`/supabase/migrations/18_add_ai_analysis_to_rfq.sql`
- 分析API：`/app/api/rfqs/[id]/analyze-quotations/route.ts`
- 比价页面：`/app/rfqs/[id]/comparison/page.tsx`
- 类型定义：`/lib/types/rfq.ts`（需更新）
