# RFQ 功能改进说明

## 更新日期
2024年11月11日 16:15

## 🎉 新增功能

### 1. 项目选择器
**问题**: 之前需要通过URL参数传递项目ID，不够灵活  
**改进**: 
- ✅ 在RFQ创建页面添加项目下拉选择器
- ✅ 显示项目编号和名称
- ✅ 选择后自动显示客户名称
- ✅ 支持从URL参数自动填充（保持向后兼容）
- ✅ 项目选择为必填项（带*标记）

**位置**: RFQ创建页面 - 基础信息卡片第一个字段

### 2. 产品库选择功能 (Select from Library)
**问题**: "Select from Library"按钮没有实现功能  
**改进**:
- ✅ 创建产品选择对话框组件 (`components/rfq/product-select-dialog.tsx`)
- ✅ 支持搜索产品（按名称、SKU、料号）
- ✅ 多选产品（复选框）
- ✅ 显示产品详情（分类、描述、单位、MOQ）
- ✅ 选中产品自动添加到RFQ项目列表
- ✅ 智能默认值（自动填充MOQ、单位等）
- ✅ 按项目过滤产品

**特性**:
- 响应式设计
- 实时搜索
- 空状态提示
- Loading状态
- 选中计数显示

### 3. API端点完善

#### 新增 `/api/suppliers` 
**功能**: 获取供应商列表
- 支持按项目ID筛选（为未来供应商推荐做准备）
- 支持搜索（名称、供应商编号、中文名）
- 默认只显示激活的供应商
- 按名称排序

#### 新增 `/api/products`
**功能**: 获取产品列表
- 支持按项目ID筛选
- 支持按分类筛选
- 支持按状态筛选（默认Active）
- 支持搜索（名称、SKU、料号、中文名）
- 包含产品分类信息
- 按创建时间倒序

#### 新增 `/api/projects`
**功能**: 获取项目列表
- 支持按客户ID筛选
- 支持按状态筛选
- 支持搜索（名称、项目编号、客户名）
- 返回简化字段（id, name, customer等）

### 4. 导入功能 (Import Items)
**问题**: "Import Items"按钮没有功能  
**改进**:
- ✅ 添加点击事件处理
- ✅ 显示提示消息（功能即将推出）
- ⏳ 后续可以实现Excel/CSV导入

**计划实现**:
```typescript
// 未来可以添加
<input
  type="file"
  accept=".xlsx,.xls,.csv"
  onChange={handleFileImport}
/>
```

## 📁 新增文件

```
创建的文件：
├── app/api/suppliers/route.ts          # 供应商API
├── app/api/products/route.ts           # 产品API
├── app/api/projects/route.ts           # 项目API
└── components/rfq/product-select-dialog.tsx  # 产品选择对话框
```

## 🔄 修改的文件

### `app/rfqs/new/page.tsx`
**主要改动**:
1. 添加项目选择器
   - 新增 `projects` state
   - 新增 `selectedProjectId` state（替代固定的projectId）
   - 添加项目API调用
   
2. 改进供应商加载
   - 根据选中的项目动态加载供应商
   - 修复供应商过滤逻辑
   
3. 集成产品选择对话框
   - 添加 `productDialogOpen` state
   - 添加 `handleSelectProducts` 方法
   - 导入并使用 `ProductSelectDialog` 组件
   
4. 添加导入功能占位
   - 添加 `handleImportItems` 方法
   - 显示即将推出提示

5. 表单验证更新
   - 改为检查 `selectedProjectId` 而不是 `projectId`
   - 更友好的错误提示

## 🎨 UI/UX 改进

### 项目选择器
```tsx
<Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
  <SelectTrigger>
    <SelectValue placeholder="Select a project..." />
  </SelectTrigger>
  <SelectContent>
    {projects.map(project => (
      <SelectItem key={project.id} value={project.id}>
        {project.project_number} - {project.name}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

**特性**:
- 显示项目编号和名称
- 选中后显示客户名称
- 必填字段标记（红色*）

### 产品选择对话框
**布局**:
- 标题和说明
- 搜索框（带图标）
- 产品列表（可滚动，最大高度）
- 底部操作按钮

**产品项显示**:
- 复选框选择
- 产品名称（中英文）
- 分类标签
- SKU、料号、单位、MOQ
- 产品描述（限两行）
- 悬停高亮效果

### 按钮状态
- **Select from Library**: 项目未选择时禁用
- **Import Items**: 点击显示提示
- **提交按钮**: Loading时禁用

## 🔍 使用流程

### 新的创建流程
```
1. 打开创建RFQ页面
   ↓
2. 选择项目（必需）
   ├─ 从下拉菜单选择
   └─ 或URL参数自动填充
   ↓
3. 选择供应商
   ├─ 根据项目智能加载
   └─ 可选择多个
   ↓
4. 添加产品项目
   ├─ 手动输入
   ├─ 从产品库选择 ← 新功能
   └─ 导入Excel/CSV（待实现）
   ↓
5. 填写其他信息
   ↓
6. 保存或发送
```

### 产品库选择流程
```
1. 点击"Select from Library"按钮
   ↓
2. 对话框打开，显示产品列表
   ├─ 根据项目过滤产品
   └─ 可以搜索筛选
   ↓
3. 选择需要的产品（多选）
   ├─ 点击行或复选框
   └─ 查看产品详情
   ↓
4. 点击"Add X Products"
   ↓
5. 选中产品自动添加到项目列表
   └─ 自动填充：名称、SKU、单位、数量(MOQ)
```

## 🐛 修复的问题

### 1. 供应商列表为空
**原因**: 
- 没有 `/api/suppliers` 端点
- 过滤逻辑有误

**修复**:
- ✅ 创建供应商API端点
- ✅ 正确实现激活状态过滤
- ✅ 添加搜索功能
- ✅ 按名称排序

### 2. 项目ID硬编码
**原因**: 依赖URL参数，不够灵活

**修复**:
- ✅ 添加项目选择器
- ✅ 保持URL参数兼容性
- ✅ 改进用户体验

### 3. 产品库功能缺失
**原因**: 按钮没有实现

**修复**:
- ✅ 创建完整的产品选择对话框
- ✅ 集成到RFQ创建流程
- ✅ 实现搜索和多选

### 4. 导入功能缺失
**原因**: 按钮没有实现

**修复**:
- ✅ 添加点击处理
- ✅ 提示用户功能开发中
- 📝 为未来实现准备接口

## 📊 API 参数说明

### GET /api/suppliers
**查询参数**:
- `project_id` (可选): 按项目筛选
- `is_active` (可选): 激活状态，默认true
- `search` (可选): 搜索关键词

**响应**: Supplier[]
```typescript
{
  id: string;
  supplier_number: string;
  name: string;
  name_cn?: string;
  is_active: boolean;
  // ...其他字段
}
```

### GET /api/products
**查询参数**:
- `project_id` (可选): 按项目筛选
- `category_id` (可选): 按分类筛选
- `status` (可选): 状态筛选，默认Active
- `search` (可选): 搜索关键词

**响应**: Product[]
```typescript
{
  id: string;
  sku: string;
  name: string;
  unit: string;
  moq?: number;
  product_categories?: { name: string };
  // ...其他字段
}
```

### GET /api/projects
**查询参数**:
- `customer_id` (可选): 按客户筛选
- `status` (可选): 按状态筛选
- `search` (可选): 搜索关键词

**响应**: Project[]
```typescript
{
  id: string;
  project_number: string;
  name: string;
  customer_name: string;
  status: string;
  // ...其他字段
}
```

## ⚙️ 配置选项

### 产品选择对话框
```typescript
<ProductSelectDialog
  open={boolean}              // 控制显示/隐藏
  onOpenChange={(open) => {}} // 状态变化回调
  onSelectProducts={(items) => {}} // 选中产品回调
  projectId={string}          // 当前项目ID（用于过滤）
/>
```

### RFQItem 数据结构
```typescript
{
  product_id?: string;        // 产品ID（从库选择时）
  product_name: string;       // 产品名称*
  sku?: string;              // SKU
  part_number?: string;      // 料号
  description?: string;      // 描述
  quantity: number;          // 数量*
  unit: string;             // 单位*
  specs?: Record<string, any>; // 规格
}
```

## 🎯 下一步计划

### 短期 (1-2周)
1. **Excel/CSV导入**
   - 使用 `xlsx` 或 `papaparse` 库
   - 模板下载功能
   - 数据验证

2. **产品搜索优化**
   - 添加高级筛选（价格范围、库存等）
   - 最近使用的产品
   - 收藏产品

3. **批量操作**
   - 批量编辑数量
   - 批量删除
   - 模板保存

### 中期 (1-2月)
4. **供应商推荐**
   - 基于项目历史推荐供应商
   - 显示历史报价
   - 供应商评分

5. **产品价格历史**
   - 显示历史采购价
   - 价格趋势图
   - 价格预警

6. **RFQ模板**
   - 保存常用RFQ为模板
   - 快速创建
   - 模板管理

## 🔒 安全考虑

1. **API认证**: 所有API需要用户登录
2. **数据验证**: 前后端双重验证
3. **权限控制**: 基于角色的访问控制（待实现RLS）
4. **SQL注入防护**: 使用Supabase参数化查询

## 📚 相关文档

- [RFQ功能指南](./RFQ_FEATURE_GUIDE.md)
- [快速启动](./RFQ_QUICK_START.md)
- [实施总结](./RFQ_IMPLEMENTATION_SUMMARY.md)

## ✅ 测试检查清单

- [x] 项目选择器正常工作
- [x] 供应商列表正常加载
- [x] 产品选择对话框打开/关闭
- [x] 产品搜索功能
- [x] 多选产品
- [x] 产品添加到列表
- [x] 导入按钮显示提示
- [x] 表单验证（项目必选）
- [x] 提交RFQ成功
- [ ] Excel导入（待实现）
- [ ] 文件上传（待实现）

---

**改进完成！** 现在RFQ创建流程更加完整和用户友好。
