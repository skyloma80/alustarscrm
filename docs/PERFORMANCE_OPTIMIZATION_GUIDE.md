# Next.js 性能优化完整指南

## 📊 当前项目性能状态

根据已实施的优化，项目已完成以下性能提升：

| 模块 | 优化前 | 优化后 | 提升 |
|------|--------|--------|------|
| Projects 列表 | 7244ms | < 500ms | 93% ⬇️ |
| Purchase Orders 列表 | 8092ms | < 500ms | 94% ⬇️ |
| 图片加载 | 未优化 | WebP/AVIF | ~50% ⬇️ |

---

## 1️⃣ Next.js 配置优化

### ✅ 已完成（next.config.mjs）

```javascript
{
  // 图片优化
  images: {
    unoptimized: false,
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    remotePatterns: [{ protocol: 'https', hostname: '**.supabase.co' }]
  },
  
  // 性能优化
  reactStrictMode: true,
  swcMinify: true,
  
  // 编译优化
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn']
    } : false
  },
  
  // 按需导入
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons']
  }
}
```

---

## 2️⃣ 数据库优化（Supabase）

### ✅ 已完成的索引优化

#### Projects 表（migration 30）
```sql
-- pg_trgm 模糊搜索（10-100倍性能提升）
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_projects_name_trgm ON projects USING gin (name gin_trgm_ops);
CREATE INDEX idx_projects_customer_name_trgm ON projects USING gin (customer_name gin_trgm_ops);

-- 组合索引（筛选 + 排序）
CREATE INDEX idx_projects_status_created ON projects (status, created_at DESC);
CREATE INDEX idx_projects_stage_created ON projects (stage, created_at DESC);
```

#### Purchase Orders 表（migration 65）
```sql
-- 模糊搜索索引
CREATE INDEX idx_purchase_orders_po_number_trgm ON purchase_orders USING gin (po_number gin_trgm_ops);
CREATE INDEX idx_purchase_orders_supplier_name_trgm ON purchase_orders USING gin (supplier_name gin_trgm_ops);

-- 组合索引
CREATE INDEX idx_purchase_orders_status_created ON purchase_orders (status, created_at DESC);
CREATE INDEX idx_purchase_orders_supplier_status_created ON purchase_orders (supplier_id, status, created_at DESC);
```

### 🎯 推荐为其他表添加索引

#### RFQs 表
```sql
CREATE INDEX IF NOT EXISTS idx_rfqs_rfq_number_trgm ON rfqs USING gin (rfq_number gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_rfqs_customer_name_trgm ON rfqs USING gin (customer_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_rfqs_status_created ON rfqs (status, created_at DESC);
```

#### Quotations 表
```sql
CREATE INDEX IF NOT EXISTS idx_quotations_quotation_number_trgm ON quotations USING gin (quotation_number gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_quotations_customer_id ON quotations (customer_id);
CREATE INDEX IF NOT EXISTS idx_quotations_status_created ON quotations (status, created_at DESC);
```

#### Orders 表
```sql
CREATE INDEX IF NOT EXISTS idx_orders_order_number_trgm ON orders USING gin (order_number gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_project_id ON orders (project_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders (status, created_at DESC);
```

---

## 3️⃣ 前端代码优化

### ✅ 已修复的反模式

#### 问题 1: Supabase 客户端重复创建
```typescript
// ❌ 错误：每次渲染创建新实例
const loadData = useCallback(async () => {
  const supabase = createClient()  // 新引用！
  // ...
}, [])

// ✅ 正确：使用 useMemo 缓存
const supabase = useMemo(() => createClient(), [])

const loadData = useCallback(async () => {
  // 使用缓存的实例
}, [supabase])
```

#### 问题 2: useEffect 重复触发
```typescript
// ❌ 错误：依赖过多，频繁触发
useEffect(() => {
  loadData()
}, [searchTerm, status, page, supabase])

// ✅ 正确：只依赖 loadData
const loadData = useCallback(async () => {
  // 逻辑
}, [searchTerm, status, page, supabase])

useEffect(() => {
  void loadData()
}, [loadData])
```

### 🎯 推荐的优化模式

#### 1. 动态导入重组件
```typescript
import dynamic from 'next/dynamic'

// 延迟加载 Chart 组件
const ChartComponent = dynamic(() => import('@/components/chart'), {
  loading: () => <Skeleton className="h-64 w-full" />,
  ssr: false  // 客户端组件可禁用 SSR
})

// PDF 生成器（仅客户端）
const PDFGenerator = dynamic(() => import('@/components/pdf-generator'), {
  ssr: false
})
```

#### 2. React Server Components（RSC）
```typescript
// ✅ 服务端组件（默认，性能更好）
async function ProjectList() {
  const projects = await fetchProjects()  // 服务端直接查询
  return <div>{projects.map(...)}</div>
}

// 🎯 客户端组件（需要交互时）
'use client'
function ProjectFilters() {
  const [filters, setFilters] = useState({})
  return <FilterUI />
}
```

#### 3. 数据缓存策略
```typescript
// API 路由缓存（1小时）
export const revalidate = 3600

// fetch 缓存
const data = await fetch('/api/data', {
  next: { revalidate: 3600 }
})

// React cache（服务端组件）
import { cache } from 'react'

const getCachedProjects = cache(async () => {
  return await supabase.from('projects').select('*')
})
```

#### 4. 虚拟滚动（大列表）
```typescript
import { useVirtualizer } from '@tanstack/react-virtual'

function LargeTable({ data }) {
  const parentRef = useRef<HTMLDivElement>(null)
  
  const virtualizer = useVirtualizer({
    count: data.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 50,
  })

  return (
    <div ref={parentRef} style={{ height: '600px', overflow: 'auto' }}>
      <div style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map(item => (
          <div key={item.key} style={{ height: item.size }}>
            {data[item.index].name}
          </div>
        ))}
      </div>
    </div>
  )
}
```

---

## 4️⃣ 图片优化

### 使用 Next.js Image 组件

```typescript
import Image from 'next/image'

// ✅ 自动优化
<Image
  src="/product.jpg"
  alt="Product"
  width={500}
  height={300}
  placeholder="blur"      // 懒加载占位符
  blurDataURL="data:..."  // 模糊缩略图
  priority={isAboveFold}  // 首屏图片优先加载
  quality={85}            // 质量（默认 75）
/>

// Supabase Storage 图片
<Image
  src={`${supabaseUrl}/storage/v1/object/public/bucket/image.jpg`}
  alt="Remote"
  width={300}
  height={200}
  loading="lazy"  // 懒加载
/>
```

### 优化建议
- 使用 WebP/AVIF 格式（已配置）
- 提供响应式尺寸（deviceSizes）
- 首屏图片设置 `priority={true}`
- 非首屏图片使用 `loading="lazy"`

---

## 5️⃣ 数据查询优化

### Supabase 查询最佳实践

```typescript
// ❌ 避免：查询所有字段
const { data } = await supabase
  .from('orders')
  .select('*')

// ✅ 推荐：只查询需要的字段
const { data } = await supabase
  .from('orders')
  .select('id, order_number, customer_name, total_amount, status')

// ✅ 更好：使用分页
const { data, count } = await supabase
  .from('orders')
  .select('id, order_number, customer_name, total_amount, status', { count: 'exact' })
  .range(0, 19)  // 第一页（0-19）
  .order('created_at', { ascending: false })

// ✅ 嵌套查询优化（避免 N+1）
const { data } = await supabase
  .from('orders')
  .select(`
    id,
    order_number,
    customer:customers!inner(id, name, email),
    items:order_items(product_name, quantity, unit_price)
  `)
  .limit(20)
```

---

## 6️⃣ Bundle 优化

### 分析 Bundle 大小

```bash
# 安装分析工具
npm install -D @next/bundle-analyzer

# 配置 next.config.mjs
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

module.exports = withBundleAnalyzer(nextConfig)

# 运行分析
ANALYZE=true npm run build
```

### 优化建议
- 按需导入库（tree shaking）
- 使用 `dynamic import` 拆分代码
- 移除未使用的依赖
- 使用轻量级替代品（如 dayjs 代替 moment）

---

## 7️⃣ 生产环境优化

### 部署前检查清单

- [ ] 启用图片优化（`unoptimized: false`）
- [ ] 移除 console.log（已配置）
- [ ] 启用 SWC 压缩（已配置）
- [ ] 配置 CDN（Vercel/Cloudflare）
- [ ] 启用 Gzip/Brotli 压缩
- [ ] 设置缓存头（Cache-Control）
- [ ] 启用 HTTP/2
- [ ] 配置数据库连接池
- [ ] 添加性能监控（Vercel Analytics）

### 环境变量优化

```env
# .env.production
NODE_ENV=production
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# 启用所有优化
NEXT_TELEMETRY_DISABLED=1
```

---

## 8️⃣ 监控和分析

### 添加性能监控

```typescript
// app/layout.tsx
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Analytics } from '@vercel/analytics/react'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  )
}
```

### 自定义性能追踪

```typescript
// 测量数据加载时间
const startTime = performance.now()
const data = await fetchData()
const endTime = performance.now()
console.log(`📊 Data loaded in ${(endTime - startTime).toFixed(0)}ms`)
```

---

## 9️⃣ 常见性能问题排查

### 问题 1: 列表加载慢（>3秒）
**原因**: 缺少数据库索引
**解决**: 添加 pg_trgm 索引和组合索引（见第2节）

### 问题 2: 重复 API 请求
**原因**: Supabase 客户端重复创建
**解决**: 使用 `useMemo` 缓存实例（见第3节）

### 问题 3: 图片加载慢
**原因**: 未使用 Next.js Image 优化
**解决**: 使用 `<Image>` 组件（见第4节）

### 问题 4: 首屏加载慢
**原因**: 同步加载所有组件
**解决**: 使用 `dynamic import` 和懒加载

### 问题 5: 查询返回大量数据
**原因**: 未使用分页
**解决**: 添加 `.range()` 和 `.limit()`

---

## 🎯 优先级建议

### 高优先级（立即执行）
1. ✅ 启用图片优化（已完成）
2. ✅ 添加数据库索引（Projects 和 Purchase Orders 已完成）
3. ✅ 修复 Supabase 客户端重复创建（已完成）
4. 🔲 为其他列表页添加索引（RFQs, Quotations, Orders）

### 中优先级（本周完成）
5. 🔲 使用虚拟滚动优化大列表
6. 🔲 动态导入重组件（Chart, PDF Generator）
7. 🔲 添加数据缓存策略
8. 🔲 Bundle 分析和优化

### 低优先级（后续优化）
9. 🔲 添加性能监控
10. 🔲 配置 CDN
11. 🔲 启用增量静态生成（ISR）

---

## 📚 相关文档

- [Next.js 性能优化官方文档](https://nextjs.org/docs/app/building-your-application/optimizing)
- [Supabase 性能优化](https://supabase.com/docs/guides/database/performance)
- [React 性能优化](https://react.dev/learn/render-and-commit)
- 项目内文档：
  - `docs/PROJECTS_PERFORMANCE_FIX.md`
  - `docs/PURCHASE_ORDERS_PERFORMANCE_FIX.md`

---

**最后更新**: 2025-12-09
**状态**: ✅ 核心优化已完成，性能提升 90%+
