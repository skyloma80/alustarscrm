# RFQ 导航优化 - 项目上下文保持

## 🎯 问题描述

之前的问题：
- 用户在项目详情页（`/projects/[id]?tab=rfqs`）操作 RFQ
- 点击"新建 RFQ"或"查看详情"会跳转到独立的 `/rfqs` 路径
- 操作完成后无法回到原项目页面
- 用户体验不佳，需要手动返回

## ✅ 解决方案

### 1. 项目 RFQ 标签页 (`rfqs-tab.tsx`)

**修改内容**：
- 所有指向 `/rfqs` 的链接添加 `target="_blank"`
- 在新标签页打开，不离开项目页面

```typescript
// 新建 RFQ
<Link href={`/rfqs/new?project_id=${projectId}`} target="_blank">
  <Button>New RFQ</Button>
</Link>

// 查看详情
<Link href={`/rfqs/${rfq.id}`} target="_blank">
  <Button>View</Button>
</Link>
```

### 2. RFQ 创建页面 (`rfqs/new/page.tsx`)

**修改内容**：
- 从 URL 参数获取 `project_id`
- 创建成功后，如果有 `project_id`，返回项目页面

```typescript
// 创建完成后的跳转逻辑
if (urlProjectId) {
  router.push(`/projects/${urlProjectId}?tab=rfqs`);
} else {
  router.push(`/rfqs/${data.id}`);
}
```

### 3. RFQ 详情页面 (`rfqs/[id]/page.tsx`)

**修改内容**：
- 返回按钮根据 RFQ 是否属于项目动态显示文本
- 删除操作完成后返回正确位置

```typescript
// 返回按钮
<Button onClick={() => {
  if (rfq?.project_id) {
    router.push(`/projects/${rfq.project_id}?tab=rfqs`);
  } else {
    router.push('/rfqs');
  }
}}>
  <ArrowLeft />
  {rfq?.project_id ? '返回项目' : '返回列表'}
</Button>

// 删除后跳转
if (rfq?.project_id) {
  router.push(`/projects/${rfq.project_id}?tab=rfqs`);
} else {
  router.push('/rfqs');
}
```

### 4. RFQ 比价页面 (`rfqs/[id]/comparison/page.tsx`)

**修改内容**：
- 所有返回操作都检查 `project_id`
- 自动返回到项目页面或 RFQ 详情页

```typescript
// 返回按钮
<Button onClick={() => {
  if (rfq?.project_id) {
    router.push(`/projects/${rfq.project_id}?tab=rfqs`);
  } else {
    router.push(`/rfqs/${params?.id}`);
  }
}}>
  <ArrowLeft />
  {rfq?.project_id ? '返回项目' : '返回RFQ'}
</Button>
```

---

## 🎨 用户体验流程

### 场景 1: 从项目创建 RFQ

```
项目页面 (/projects/proj_123?tab=rfqs)
  ↓ 点击"New RFQ" (新标签页打开)
新标签: RFQ 创建页面 (/rfqs/new?project_id=proj_123)
  ↓ 填写信息并创建
新标签: 自动跳转回项目页面 (/projects/proj_123?tab=rfqs)
  ↓ 关闭新标签
原标签: 项目页面 (刷新后看到新 RFQ)
```

### 场景 2: 查看项目的 RFQ 详情

```
项目页面 (/projects/proj_123?tab=rfqs)
  ↓ 点击"查看详情" (新标签页打开)
新标签: RFQ 详情页 (/rfqs/rfq_456)
  ↓ 查看/编辑/删除
  ↓ 点击"返回项目"
新标签: 自动跳转回项目页面 (/projects/proj_123?tab=rfqs)
```

### 场景 3: 查看比价分析

```
RFQ 详情页 (/rfqs/rfq_456)
  ↓ 点击"比价分析"
比价页面 (/rfqs/rfq_456/comparison)
  ↓ 分析完成
  ↓ 点击"返回项目"
项目页面 (/projects/proj_123?tab=rfqs)
```

---

## 📋 文件修改清单

| 文件路径 | 修改内容 | 行数 |
|---------|---------|-----|
| `app/projects/[id]/_components/rfqs-tab.tsx` | 链接添加 `target="_blank"` | 3处 |
| `app/rfqs/new/page.tsx` | 创建完成后返回项目 | 1处 |
| `app/rfqs/[id]/page.tsx` | 返回和删除逻辑 | 2处 |
| `app/rfqs/[id]/comparison/page.tsx` | 所有返回操作 | 5处 |

---

## 🔍 技术要点

### 1. URL 参数传递

```typescript
// 创建 RFQ 时带上项目 ID
<Link href={`/rfqs/new?project_id=${projectId}`}>

// 在目标页面获取
const searchParams = useSearchParams();
const urlProjectId = searchParams?.get('project_id');
```

### 2. 数据库关联检查

```typescript
// RFQ 表中有 project_id 字段
const rfq = await fetch(`/api/rfqs/${id}`);
if (rfq?.project_id) {
  // 这个 RFQ 属于某个项目
}
```

### 3. 智能返回逻辑

```typescript
// 通用返回函数
function navigateBack() {
  if (rfq?.project_id) {
    router.push(`/projects/${rfq.project_id}?tab=rfqs`);
  } else {
    router.push('/rfqs'); // 独立创建的 RFQ 返回列表
  }
}
```

---

## ✨ 优势

1. **上下文保持** - 用户始终知道自己在哪个项目中
2. **减少迷失** - 不会在多个 RFQ 页面间迷失方向
3. **提高效率** - 快速返回项目继续其他操作
4. **灵活性** - 支持独立的 RFQ（不属于项目的）
5. **多标签友好** - 新标签页打开不影响原页面

---

## 🚀 后续优化建议

### 1. 面包屑导航

```typescript
<Breadcrumb>
  <BreadcrumbItem>项目</BreadcrumbItem>
  <BreadcrumbItem>{project.name}</BreadcrumbItem>
  <BreadcrumbItem>RFQ</BreadcrumbItem>
  <BreadcrumbItem>{rfq.rfq_number}</BreadcrumbItem>
</Breadcrumb>
```

### 2. 项目内嵌创建对话框

```typescript
// 不跳转新页面，使用对话框
<Dialog>
  <DialogContent className="max-w-4xl">
    <CreateRFQForm projectId={projectId} />
  </DialogContent>
</Dialog>
```

### 3. RFQ 详情抽屉

```typescript
// 在项目页面内展开详情，不跳转
<Sheet>
  <SheetContent side="right" className="w-full sm:max-w-3xl">
    <RFQDetails rfqId={rfq.id} />
  </SheetContent>
</Sheet>
```

### 4. 全局状态管理

```typescript
// 使用 Context 或 Zustand 记住导航历史
const { returnPath, setReturnPath } = useNavigationHistory();
```

---

## 📝 测试检查清单

- [ ] 从项目创建 RFQ 后返回项目
- [ ] 从项目查看 RFQ 详情可返回项目
- [ ] 从 RFQ 比价页面可返回项目
- [ ] 删除项目的 RFQ 后返回项目
- [ ] 独立创建的 RFQ 返回 /rfqs 列表
- [ ] 新标签页打开不影响原页面
- [ ] 返回按钮文本正确显示

---

## 🔗 相关链接

- [项目详情页面](../app/projects/[id]/page.tsx)
- [RFQ 标签页](../app/projects/[id]/_components/rfqs-tab.tsx)
- [RFQ API](../app/api/rfqs/)
- [项目管理文档](./PROJECT_ANALYSIS.md)

---

**更新时间**: 2024-12-02  
**版本**: v1.0.0  
**状态**: ✅ 已完成
