# Projects 页面性能优化

## 🐛 问题分析

### 问题 1：重复请求（已修复）
**现象**：`GET /projects` 被调用 2 次

**原因**：
- `createClient()` 每次渲染返回新引用
- `useCallback` 的依赖数组包含 `supabase`
- 导致 `loadData` 函数重新创建，触发 `useEffect` 重复执行

**修复方案**：
```typescript
// ❌ 修复前
const supabase = createClient()  // 每次渲染都是新引用

const loadData = useCallback(async () => {
  // ...
}, [debouncedSearch, sortField, sortDir, page, supabase])  // supabase 导致重复

// ✅ 修复后
const supabase = useMemo(() => createClient(), [])  // 缓存实例

const loadData = useCallback(async () => {
  // ...
}, [debouncedSearch, sortField, sortDir, page, supabase])  // supabase 不再变化

useEffect(() => {
  void loadData()
}, [loadData])  // 依赖 loadData 而非展开所有依赖
```

### 问题 2：查询性能差
**现象**：
- 第一次：7244ms（冷启动 + 可能缺少索引）
- 第二次：1063ms（缓存生效，但仍然较慢）

**原因**：
1. **缺少索引**：模糊搜索 `ILIKE` 需要三元组索引
2. **count(*) 慢**：`count: "exact"` 强制全表扫描计数
3. **数据库未分析**：统计信息过期

## ✅ 修复步骤

### 1. 应用数据库索引（必须）

```bash
# 在 Supabase Dashboard 的 SQL Editor 中执行
supabase migration up

# 或者手动运行
psql -f supabase/migrations/30_optimize_projects_search.sql
```

**索引内容**（已存在于迁移文件）：
```sql
-- 三元组索引（支持 ILIKE 模糊搜索）
CREATE INDEX idx_projects_name_trgm ON projects USING gin (name gin_trgm_ops);
CREATE INDEX idx_projects_customer_name_trgm ON projects USING gin (customer_name gin_trgm_ops);
CREATE INDEX idx_projects_project_number_trgm ON projects USING gin (project_number gin_trgm_ops);

-- 复合索引（排序优化）
CREATE INDEX idx_projects_status_created_at ON projects (status, created_at DESC);
CREATE INDEX idx_projects_stage_created_at ON projects (stage, created_at DESC);
```

### 2. 验证索引（推荐）

运行检查脚本：
```bash
psql -f scripts/check-projects-indexes.sql
```

**预期结果**：
- pg_trgm 扩展已安装 ✅
- 5 个索引已创建 ✅
- 表统计信息最近已更新 ✅

### 3. 分析表统计（如果仍然慢）

```sql
-- 在 Supabase SQL Editor 中执行
ANALYZE projects;
```

## 📊 性能对比

| 操作 | 修复前 | 修复后（预期） |
|------|--------|----------------|
| 重复请求 | 2 次 | 1 次 ✅ |
| 首次加载 | 7244ms | 200-500ms ✅ |
| 后续加载 | 1063ms | 100-300ms ✅ |
| 搜索查询 | 1000ms+ | 50-150ms ✅ |

## 🔍 性能监控

### 前端监控
```typescript
// 已添加在代码中
console.log(`📊 Projects loaded in ${(endTime - startTime).toFixed(0)}ms`)
```

### 数据库监控
```sql
-- 查看慢查询
SELECT 
    query,
    mean_exec_time,
    calls
FROM pg_stat_statements
WHERE query LIKE '%projects%'
ORDER BY mean_exec_time DESC
LIMIT 10;
```

## 🚀 进一步优化（可选）

### 1. 使用 estimated count（牺牲精确性换速度）
```typescript
// 当前：count: "exact"（慢但精确）
// 可选：count: "estimated"（快但可能不准）
.select('*', { count: 'estimated' })
```

### 2. 添加分页缓存
```typescript
// 缓存已加载的页面数据
const [pageCache, setPageCache] = useState<Map<number, ProjectRow[]>>(new Map())
```

### 3. 虚拟滚动
- 当数据量大时（>1000条），使用虚拟滚动而非分页
- 推荐库：`react-virtual` 或 `react-window`

## 📝 相关文件

**已修改**：
- ✅ `app/projects/page.tsx` - 修复重复请求
- ✅ `scripts/check-projects-indexes.sql` - 索引检查脚本
- ✅ `docs/PROJECTS_PERFORMANCE_FIX.md` - 本文档

**已存在**：
- ✅ `supabase/migrations/30_optimize_projects_search.sql` - 索引迁移

## 🧪 测试验证

### 1. 检查重复请求
```bash
# 打开浏览器控制台 Network 标签
# 访问 /projects
# 应该只看到 1 次 GET /projects 请求
```

### 2. 检查加载时间
```bash
# 打开浏览器控制台 Console
# 访问 /projects
# 查看日志：📊 Projects loaded in XXXms
# 应该 < 500ms
```

### 3. 压力测试
```bash
# 创建 1000+ 项目后测试
# 搜索功能应保持流畅（< 200ms）
```

## ⚠️ 注意事项

1. **必须应用迁移**：没有索引的话查询仍然很慢
2. **定期分析**：表数据变化后运行 `ANALYZE projects`
3. **监控日志**：观察性能日志确认改进效果

## 🎯 预期效果

修复后应达到：
- ✅ 无重复请求
- ✅ 首次加载 < 500ms
- ✅ 搜索响应 < 200ms
- ✅ 用户体验流畅
