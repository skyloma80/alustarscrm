# 智能报价系统实施计划

> **实施周期**: 6-8周  
> **优先级**: P0 (高优先级)  
> **状态**: 待实施  
> **重要补充**: [贸易条款费用处理方案](./QUOTATION_TRADE_TERMS_COSTING.md)

---

## ⚠️ 核心业务需求补充

基于实际外贸业务需求，智能报价系统必须解决：

1. **贸易条款费用分摊** - 不同Incoterms (FOB/CIF/DDP) 有不同的费用构成
2. **成本数据流** - 从RFQ→采购计划→项目产品库→报价单的成本同步
3. **服务商询价** - 物流、保险等费用需要实时向服务商询价
4. **草稿持久化** - 询价过程可能中断，需要保存当前状态

**详细方案**: 请参阅 [贸易条款费用处理方案](./QUOTATION_TRADE_TERMS_COSTING.md)

---

## 📅 实施阶段

### 阶段0: 成本流和费用基础 (第1-2周) ⭐ 新增

#### 任务清单

**0.1 成本数据流修复**
- [ ] 扩展 `products_projects` 表，添加采购成本字段
- [ ] 创建PO确认时自动同步成本的触发器
- [ ] API: 从采购计划获取确认成本

**0.2 贸易条款费用系统**
- [ ] 创建 `quotation_drafts` 表 - 报价草稿
- [ ] 创建 `quotation_service_inquiries` 表 - 服务商询价
- [ ] 创建费用分摊配置数据结构

**0.3 服务商询价集成**
- [ ] API: 物流费用询价
- [ ] API: 保险费用询价
- [ ] 询价状态追踪机制

---

### 阶段1: AI智能功能数据库准备 (第3周)

#### 任务清单

**1.1 创建新数据表**
- [x] `quotation_ai_insights` - AI分析结果存储
- [x] `quotation_pricing_history` - 历史定价记录
- [ ] 扩展 `quotation_items` 表字段

**1.2 配置AI Agents**
```sql
-- 需要在 ai_agents 表中创建4个新Agent
INSERT INTO ai_agents (name, display_name, category, ai_model) VALUES
('quotation_product_recommender', '报价产品推荐助手', 'recommendation', 'deepseek-chat'),
('quotation_smart_pricing', '智能定价助手', 'pricing', 'deepseek-reasoner'),
('quotation_profit_analyzer', '利润分析助手', 'analysis', 'deepseek-chat'),
('quotation_content_generator', '报价内容生成助手', 'generation', 'deepseek-chat');
```

**1.3 数据迁移**
- 历史报价数据导入 `quotation_pricing_history`
- 计算历史利润率
- 建立产品-客户关联统计

---

### 阶段2: 后端API开发 (第2-3周)

#### 2.1 产品推荐API

**路径**: `/api/quotations/recommend-products`

**请求**:
```typescript
POST /api/quotations/recommend-products
{
  project_id: string;
  customer_id: string;
  current_items?: string[];  // 已添加的产品ID
}
```

**响应**:
```typescript
{
  recommendations: Array<{
    product_id: string;
    product_name: string;
    sku: string;
    confidence: number;
    reason: string;
    suggested_price: number;
    historical: {
      times_quoted: number;
      acceptance_rate: number;
    };
  }>;
}
```

**实现要点**:
1. 查询项目关联产品
2. 分析客户历史订单
3. 调用AI Agent生成推荐
4. 计算推荐置信度
5. 返回建议价格

---

#### 2.2 智能定价API

**路径**: `/api/quotations/suggest-pricing`

**请求**:
```typescript
POST /api/quotations/suggest-pricing
{
  product_id: string;
  customer_id: string;
  quantity: number;
  target_margin?: number;  // 目标利润率
}
```

**响应**:
```typescript
{
  product_id: string;
  cost_analysis: {
    effective_cost: number;
    price_with_tax: number;
    tax_refund_rate: number;
  };
  recommended_price: number;
  confidence: number;
  strategies: {
    aggressive: { price: number; margin: number };
    moderate: { price: number; margin: number };
    conservative: { price: number; margin: number };
  };
  historical: {
    min: number;
    max: number;
    avg: number;
    last: number;
  };
}
```

**实现要点**:
1. 从products表获取成本数据
2. 计算有效成本（含退税）
3. 查询历史定价
4. 调用AI生成定价建议
5. 生成三档价格策略

---

#### 2.3 利润分析API

**路径**: `/api/quotations/analyze-profit`

**请求**:
```typescript
POST /api/quotations/analyze-profit
{
  items: Array<{
    product_id: string;
    quantity: number;
    unit_price: number;
  }>;
}
```

**响应**:
```typescript
{
  items: Array<{
    product_name: string;
    unit_cost: number;
    unit_price: number;
    profit_margin: number;
    status: 'good' | 'warning' | 'critical';
  }>;
  overall: {
    total_cost: number;
    total_revenue: number;
    profit_margin: number;
    target_margin: number;
  };
  warnings: Array<{
    severity: string;
    message: string;
  }>;
}
```

**实现要点**:
1. 查询每个产品的成本
2. 计算单项和整体利润率
3. 应用风险预警规则
4. 对比目标利润率

---

#### 2.4 内容生成API

**路径**: `/api/quotations/generate-content`

**请求**:
```typescript
POST /api/quotations/generate-content
{
  type: 'description' | 'summary' | 'terms';
  context: {
    product?: Product;
    project?: Project;
    customer?: Customer;
    items?: QuotationItem[];
  };
}
```

**响应**:
```typescript
{
  content: string;
  language: 'en' | 'zh';
}
```

---

### 阶段3: 前端改造 (第4-5周)

#### 3.1 组件结构设计

```
app/quotations/new/
├── page.tsx                          # 主页面（重构）
└── _components/
    ├── quotation-form.tsx            # 基础表单
    ├── ai-recommendation-panel.tsx   # AI推荐面板
    ├── profit-analysis-panel.tsx     # 利润分析面板
    ├── product-item-row.tsx          # 产品行（增强）
    ├── pricing-strategy-dialog.tsx   # 定价策略对话框
    └── scenario-comparison.tsx       # 方案对比组件
```

#### 3.2 页面布局改造

**当前布局**:
```
┌────────────────────────────────┐
│ 全屏单列表单                    │
│ - 项目/客户                     │
│ - 产品列表                      │
│ - 价格计算                      │
└────────────────────────────────┘
```

**新布局**:
```
┌─────────────────────┬──────────────────┐
│ 主表单区 (60%)      │ AI面板 (40%)      │
│ - 基础信息          │ - 产品推荐        │
│ - 产品列表          │ - 利润分析        │
│ - 价格汇总          │ - AI建议          │
└─────────────────────┴──────────────────┘
│ 多方案对比区 (全宽)                      │
└─────────────────────────────────────────┘
```

---

#### 3.3 核心组件实现

**AI推荐面板组件**

```typescript
// components/quotation/ai-recommendation-panel.tsx

interface AIRecommendationPanelProps {
  projectId: string;
  customerId: string;
  currentItems: string[];
  onAddProduct: (product: ProductRecommendation) => void;
}

export function AIRecommendationPanel({
  projectId,
  customerId,
  currentItems,
  onAddProduct
}: AIRecommendationPanelProps) {
  const [recommendations, setRecommendations] = useState<ProductRecommendation[]>([]);
  const [loading, setLoading] = useState(false);

  // 加载推荐
  useEffect(() => {
    loadRecommendations();
  }, [projectId, customerId, currentItems]);

  const loadRecommendations = async () => {
    setLoading(true);
    const response = await fetch('/api/quotations/recommend-products', {
      method: 'POST',
      body: JSON.stringify({ projectId, customerId, currentItems })
    });
    const data = await response.json();
    setRecommendations(data.recommendations);
    setLoading(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          AI产品推荐
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div>加载中...</div>
        ) : (
          <div className="space-y-3">
            {recommendations.map(rec => (
              <div key={rec.product_id} className="border rounded-lg p-3">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-medium">{rec.product_name}</h4>
                    <p className="text-sm text-muted-foreground">{rec.reason}</p>
                    <div className="flex gap-4 mt-2 text-xs">
                      <span>建议价: ${rec.suggested_price}</span>
                      <span>置信度: {(rec.confidence * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => onAddProduct(rec)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

**利润分析面板组件**

```typescript
// components/quotation/profit-analysis-panel.tsx

interface ProfitAnalysisPanelProps {
  items: QuotationItem[];
}

export function ProfitAnalysisPanel({ items }: ProfitAnalysisPanelProps) {
  const [analysis, setAnalysis] = useState<ProfitAnalysis | null>(null);

  // 实时计算利润
  useEffect(() => {
    if (items.length > 0) {
      analyzeProfit();
    }
  }, [items]);

  const analyzeProfit = async () => {
    const response = await fetch('/api/quotations/analyze-profit', {
      method: 'POST',
      body: JSON.stringify({ items })
    });
    const data = await response.json();
    setAnalysis(data);
  };

  if (!analysis) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          实时利润分析
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 整体利润 */}
        <div className="p-4 bg-primary/10 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">整体利润率</span>
            <span className={cn(
              "text-2xl font-bold",
              analysis.overall.profit_margin >= 20 ? "text-green-600" :
              analysis.overall.profit_margin >= 10 ? "text-yellow-600" :
              "text-red-600"
            )}>
              {analysis.overall.profit_margin.toFixed(1)}%
            </span>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            利润: ${analysis.overall.total_profit.toFixed(2)} / 
            收入: ${analysis.overall.total_revenue.toFixed(2)}
          </div>
        </div>

        {/* 风险预警 */}
        {analysis.warnings.length > 0 && (
          <div className="space-y-2">
            {analysis.warnings.map((warning, idx) => (
              <Alert key={idx} variant={warning.severity === 'critical' ? 'destructive' : 'default'}>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{warning.message}</AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {/* 单项利润 */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium">单项利润率</h4>
          {analysis.items.map((item, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <span className="truncate flex-1">{item.product_name}</span>
              <span className={cn(
                "font-medium",
                item.status === 'good' ? "text-green-600" :
                item.status === 'warning' ? "text-yellow-600" :
                "text-red-600"
              )}>
                {item.profit_margin.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
```

**产品行增强组件**

```typescript
// components/quotation/product-item-row-enhanced.tsx

interface ProductItemRowProps {
  item: QuotationItem;
  onUpdate: (field: string, value: any) => void;
  onRemove: () => void;
  onRequestPricing: () => void;  // 新增：请求AI定价
}

export function ProductItemRowEnhanced({
  item,
  onUpdate,
  onRemove,
  onRequestPricing
}: ProductItemRowProps) {
  const [showPricingDialog, setShowPricingDialog] = useState(false);

  return (
    <TableRow>
      {/* 产品名称 */}
      <TableCell>
        <div className="flex items-center gap-2">
          <Input
            value={item.product_name}
            onChange={(e) => onUpdate('product_name', e.target.value)}
          />
          {item.ai_recommended && (
            <Sparkles className="h-4 w-4 text-yellow-500" title="AI推荐" />
          )}
        </div>
      </TableCell>

      {/* SKU */}
      <TableCell>
        <Input
          value={item.sku}
          onChange={(e) => onUpdate('sku', e.target.value)}
        />
      </TableCell>

      {/* 数量 */}
      <TableCell>
        <Input
          type="number"
          value={item.quantity}
          onChange={(e) => onUpdate('quantity', parseInt(e.target.value))}
        />
      </TableCell>

      {/* 单价 - 带AI定价按钮 */}
      <TableCell>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            value={item.unit_price}
            onChange={(e) => onUpdate('unit_price', parseFloat(e.target.value))}
          />
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setShowPricingDialog(true)}
            title="AI定价建议"
          >
            <Wand2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>

      {/* 总价 */}
      <TableCell className="text-right">
        ${item.total.toFixed(2)}
      </TableCell>

      {/* 利润率指示器 */}
      <TableCell>
        {item.profit_margin && (
          <Badge variant={
            item.profit_margin >= 20 ? 'default' :
            item.profit_margin >= 10 ? 'secondary' :
            'destructive'
          }>
            {item.profit_margin.toFixed(0)}%
          </Badge>
        )}
      </TableCell>

      {/* 删除 */}
      <TableCell>
        <Button
          size="icon"
          variant="ghost"
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </TableCell>

      {/* AI定价对话框 */}
      {showPricingDialog && (
        <PricingStrategyDialog
          productId={item.product_id}
          customerId={customerId}
          quantity={item.quantity}
          currentPrice={item.unit_price}
          onSelectPrice={(price) => {
            onUpdate('unit_price', price);
            setShowPricingDialog(false);
          }}
          onClose={() => setShowPricingDialog(false)}
        />
      )}
    </TableRow>
  );
}
```

---

#### 3.4 主页面集成

**修改 `/app/quotations/new/page.tsx`**

关键改动：

1. **添加AI推荐面板**
```typescript
// 在表单右侧添加AI面板
<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
  {/* 主表单区 - 占2列 */}
  <div className="lg:col-span-2">
    <QuotationForm {...formProps} />
  </div>
  
  {/* AI面板区 - 占1列 */}
  <div className="space-y-4">
    <AIRecommendationPanel {...aiProps} />
    <ProfitAnalysisPanel items={items} />
  </div>
</div>
```

2. **集成智能定价**
```typescript
// 为每个产品行添加AI定价按钮
const handleRequestPricing = async (productId: string) => {
  const suggestion = await fetch('/api/quotations/suggest-pricing', {
    method: 'POST',
    body: JSON.stringify({
      product_id: productId,
      customer_id: selectedCustomer.id,
      quantity: item.quantity
    })
  }).then(r => r.json());
  
  // 打开定价策略对话框
  setPricingSuggestion(suggestion);
  setPricingDialogOpen(true);
};
```

3. **实时利润计算**
```typescript
// 当产品或价格变化时，自动触发利润分析
useEffect(() => {
  const debounceTimer = setTimeout(() => {
    if (items.length > 0) {
      analyzeProfitRealtime();
    }
  }, 500); // 500ms防抖

  return () => clearTimeout(debounceTimer);
}, [items]);
```

---

### 阶段4: 测试和优化 (第6周)

#### 测试清单

**功能测试**
- [ ] 产品推荐准确性测试
- [ ] 定价建议合理性测试
- [ ] 利润计算准确性测试
- [ ] AI内容生成质量测试
- [ ] 多方案对比功能测试

**性能测试**
- [ ] API响应时间 < 2s
- [ ] AI推荐加载 < 3s
- [ ] 实时计算延迟 < 500ms
- [ ] 页面交互流畅度

**兼容性测试**
- [ ] 桌面端浏览器
- [ ] 移动端响应式
- [ ] 不同数据量场景

---

## 🎯 快速开始指南

### Step 1: 数据库初始化

```bash
# 执行数据库迁移脚本
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/migrations/21_quotation_ai_system.sql
```

### Step 2: 配置环境变量

```bash
# .env.local
AI_API_KEY=your_deepseek_api_key
AI_BASE_URL=https://api.deepseek.com/v1
AI_MODEL=deepseek-chat
```

### Step 3: 创建AI Agent种子数据

```bash
# 执行种子数据
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/seeds/09_quotation_ai_agents.sql
```

### Step 4: 启动开发服务器

```bash
npm run dev
```

### Step 5: 访问测试

```
http://localhost:3000/quotations/new?project_id=proj_machinery_2024_002
```

---

## 📊 成功指标

### 技术指标
- API可用性: > 99%
- AI推荐准确率: > 70%
- 定价建议接受率: > 60%
- 系统响应时间: < 2s

### 业务指标
- 报价准备时间: 减少50%
- 定价准确率: 提升30%
- 报价接受率: 提升15%
- 用户满意度: > 4.5/5

---

## 🔗 相关资源

- [设计文档](./INTELLIGENT_QUOTATION_SYSTEM.md)
- [API文档](./QUOTATION_API_REFERENCE.md) (待创建)
- [组件库文档](./QUOTATION_COMPONENTS.md) (待创建)
- [AI Prompt配置](./AI_PROMPT_CONFIGURATION.md)

---

**维护者**: Development Team  
**最后更新**: 2024-11-18
