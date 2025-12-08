# 实时汇率集成文档

## 概述

系统已集成免费汇率 API（ExchangeRate-API），支持自动获取和更新汇率。

## 架构

### 1. API 层 (`/api/exchange-rates`)
- **数据源**: ExchangeRate-API (https://exchangerate-api.com)
- **缓存策略**: 24小时缓存
- **基准货币**: CNY（人民币）
- **支持货币**: USD, EUR, GBP, JPY, HKD

### 2. 前端组件
- **组件**: `UnifiedDocumentEditor`
- **状态管理**: React useState + useEffect
- **更新频率**: 组件挂载时自动获取
- **手动刷新**: 支持用户手动刷新

## 功能特性

### ✅ 自动加载
- 组件挂载时自动获取最新汇率
- 如果 API 失败，使用默认汇率作为回退

### ✅ 24小时缓存
- 减少 API 请求次数
- 提高响应速度
- 降低外部依赖

### ✅ 手动刷新
- 用户可点击刷新按钮强制更新
- 显示汇率更新时间
- Toast 提示更新状态

### ✅ 汇率显示
- 实时显示当前汇率
- Badge 显示汇率值
- Tooltip 显示详细信息

### ✅ 错误处理
- API 失败时使用默认汇率
- 详细的错误日志
- 友好的用户提示

## API 端点

### GET /api/exchange-rates

**响应格式**：
```json
{
  "base": "CNY",
  "rates": {
    "CNY": 1.0,
    "USD": 0.1398,
    "EUR": 0.1289,
    "GBP": 0.1103,
    "JPY": 20.847,
    "HKD": 1.0894
  },
  "updated_at": "2025-12-08T00:00:00.000Z",
  "source": "exchangerate-api.com",
  "cached": false,
  "cache_age_hours": 0
}
```

**参数**：
- `force=true`: 强制刷新，忽略缓存

**缓存机制**：
- 首次请求：从 API 获取并缓存
- 24小时内：返回缓存数据
- 超过24小时：重新获取

## 使用示例

### 批量利润率调整
```typescript
// 成本价：¥220 CNY
// 汇率：0.1398 (实时)
// 利润率：20%

// 计算过程：
const costInUSD = 220 * 0.1398 = 30.756
const priceWithMargin = 30.756 * 1.20 = 36.91 USD
```

### 货币切换
```typescript
// 从 CNY 切换到 USD
// 自动使用最新汇率转换所有价格
```

## UI 组件

### 汇率显示 Badge
```
[1 CNY = 0.1398 USD]
```

### 刷新按钮
```
[↻] - 点击刷新汇率
```

### Toast 通知
- "汇率已更新" - 成功加载最新汇率
- "刷新失败" - 无法获取汇率

## 配置

### 默认汇率（回退值）
```typescript
const defaultExchangeRates = {
  'CNY': 1.0,
  'USD': 0.14,
  'EUR': 0.13,
  'GBP': 0.11,
  'JPY': 20.5,
  'HKD': 1.09,
}
```

### 缓存时长
```typescript
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24小时
```

## 日志输出

### 控制台日志
```
🌐 获取实时汇率...
✅ 汇率加载成功: {
  source: 'exchangerate-api.com',
  cached: false,
  rates: { ... },
  updated_at: '2025-12-08T00:00:00.000Z'
}
```

### 错误日志
```
❌ 获取汇率失败，使用默认汇率: Error: ...
```

## 升级路径

### 未来改进
1. **付费 API**: 更高频率更新、历史汇率
2. **定时任务**: 后台定时更新汇率
3. **数据库存储**: 保存汇率历史记录
4. **多基准货币**: 支持其他基准货币
5. **汇率预警**: 汇率大幅波动时通知

## 注意事项

1. **免费 API 限制**: 
   - 每月 1,500 次请求
   - 24小时缓存可大幅降低请求次数

2. **汇率精度**:
   - 实时汇率可能与银行汇率略有差异
   - 仅供参考，实际交易请以银行汇率为准

3. **网络依赖**:
   - 依赖外部 API，需要网络连接
   - API 失败时自动使用默认汇率

## 测试

### 手动测试
1. 打开报价单编辑页
2. 查看控制台日志
3. 检查汇率 Badge 显示
4. 点击刷新按钮
5. 切换货币测试

### API 测试
```bash
# 测试 API 端点
curl http://localhost:3001/api/exchange-rates

# 强制刷新
curl http://localhost:3001/api/exchange-rates?force=true
```

## 相关文件

- `app/api/exchange-rates/route.ts` - API 路由
- `components/document/unified-document-editor.tsx` - 前端组件
- `components/quotation/global-profit-margin-control.tsx` - 利润率控制

## 支持

如有问题，请查看：
1. 浏览器控制台日志
2. 服务器日志
3. API 响应内容
