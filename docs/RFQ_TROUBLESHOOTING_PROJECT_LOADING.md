# RFQ 项目加载问题排查指南

## 🔍 问题描述
在RFQ创建页面，"Select Project" 下拉框没有数据显示。

## 📋 排查步骤

### 步骤1：检查浏览器控制台
打开浏览器开发者工具（F12），查看：

#### Console标签
查找以下日志：
```
✅ 正常情况：
Projects loaded: 5 [{...}, {...}, ...]

❌ 异常情况：
Error loading projects: ...
Failed to load projects: ...
```

#### Network标签
查找 `/api/projects` 请求：
- **Status**: 应该是 `200 OK`
- **Response**: 应该返回项目数组 `[{...}, {...}]`

### 步骤2：直接访问API测试
在浏览器中直接访问：
```
http://localhost:3000/api/projects
```

**预期响应**:
```json
[
  {
    "id": "xxx",
    "project_number": "PRJ-2024-001",
    "name": "Project Name",
    "customer_name": "Customer Name",
    "status": "Active"
  }
]
```

**可能的错误响应**:
```json
{
  "error": "Error message here"
}
```

### 步骤3：检查数据库
确认数据库中有项目数据：

#### 方法A：Supabase Dashboard
1. 打开 Supabase Dashboard
2. 进入 Table Editor
3. 选择 `projects` 表
4. 查看是否有数据

#### 方法B：SQL查询
在 Supabase SQL Editor 中运行：
```sql
SELECT 
  id, 
  project_number, 
  name, 
  customer_name, 
  status,
  created_at
FROM projects
ORDER BY created_at DESC
LIMIT 10;
```

### 步骤4：检查RLS策略
如果API返回空数组 `[]`，可能是RLS（Row Level Security）策略问题。

#### 检查projects表的RLS
```sql
-- 查看当前策略
SELECT * FROM pg_policies WHERE tablename = 'projects';
```

#### 临时禁用RLS（仅用于测试）
```sql
-- ⚠️ 仅用于测试，生产环境不要这样做
ALTER TABLE projects DISABLE ROW LEVEL SECURITY;
```

#### 或添加允许读取的策略
```sql
-- 允许认证用户读取所有项目
CREATE POLICY "Allow authenticated users to read projects"
ON projects
FOR SELECT
TO authenticated
USING (true);
```

## 🛠️ 常见问题和解决方案

### 问题1：API返回 401 Unauthorized
**原因**: 用户未登录或token过期

**解决**:
1. 确认已登录
2. 刷新页面重新获取token
3. 检查 `.env.local` 中的Supabase配置

### 问题2：API返回空数组 []
**原因**: 数据库中没有数据或RLS策略阻止

**解决**:
```bash
# 方法1：创建测试项目
# 访问 /projects/new 创建项目

# 方法2：使用seed数据
cd supabase
supabase db seed
```

### 问题3：API返回 500 错误
**原因**: 数据库查询错误或连接问题

**解决**:
1. 检查Supabase连接
2. 查看服务器日志
3. 确认环境变量正确：
```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 问题4：下拉框显示 "Loading..." 一直不消失
**原因**: API请求挂起或网络问题

**解决**:
1. 检查网络连接
2. 查看Network标签是否有pending请求
3. 检查Supabase服务是否正常

### 问题5：Select显示 "No projects available"
**原因**: 数据库确实没有项目数据

**解决**:
创建第一个项目：
1. 访问 `/projects/new`
2. 填写项目信息
3. 保存项目
4. 返回RFQ创建页面刷新

## 🔧 快速修复检查清单

- [ ] 数据库中有项目数据
- [ ] 用户已登录
- [ ] `/api/projects` API正常工作
- [ ] RLS策略允许读取
- [ ] 浏览器控制台无错误
- [ ] Network请求返回200
- [ ] Supabase连接正常

## 📝 创建测试项目

如果数据库中没有项目，快速创建一个测试项目：

### 方法1：通过UI创建
1. 访问 `http://localhost:3000/projects/new`
2. 填写表单：
   - Project Number: 自动生成
   - Project Name: Test Project
   - Customer: 选择一个客户
   - Status: Active
3. 点击保存

### 方法2：直接插入数据库
```sql
INSERT INTO projects (
  id,
  project_number,
  name,
  customer_id,
  customer_name,
  status,
  stage,
  owner_id,
  created_by,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid()::text,
  'PRJ-2024-TEST-001',
  'Test Project for RFQ',
  (SELECT id FROM customers LIMIT 1),
  (SELECT name FROM customers LIMIT 1),
  'Active',
  'Inquiry',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1),
  NOW(),
  NOW()
);
```

### 方法3：使用API创建
```javascript
// 在浏览器控制台执行
fetch('/api/projects', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Test Project',
    customer_id: 'customer-id-here',
    customer_name: 'Customer Name',
    status: 'Active'
  })
});
```

## 🧪 测试API响应

### 使用curl测试
```bash
curl http://localhost:3000/api/projects
```

### 使用浏览器Fetch测试
在浏览器控制台执行：
```javascript
fetch('/api/projects')
  .then(r => r.json())
  .then(data => console.log('Projects:', data))
  .catch(err => console.error('Error:', err));
```

## 📊 预期的UI状态

### Loading状态
```
┌─────────────────────────────┐
│ Select Project *            │
│ ┌─────────────────────────┐ │
│ │ Loading projects...     │ │
│ └─────────────────────────┘ │
│ (下拉框禁用，显示loading)   │
└─────────────────────────────┘
```

### 无数据状态
```
┌─────────────────────────────┐
│ Select Project *            │
│ ┌─────────────────────────┐ │
│ │ No projects available   │ │
│ └─────────────────────────┘ │
│ ⚠️ You need to create a    │
│    project before creating │
│    an RFQ.                  │
└─────────────────────────────┘
```

### 正常状态
```
┌─────────────────────────────┐
│ Select Project *            │
│ ┌─────────────────────────┐ │
│ │ PRJ-2024-001 - Website  │ │
│ │ PRJ-2024-002 - Mobile   │ │
│ │ PRJ-2024-003 - Backend  │ │
│ └─────────────────────────┘ │
│ Customer: ABC Company       │
└─────────────────────────────┘
```

## 🔐 RLS策略示例

如果需要配置RLS策略，这里是推荐的配置：

```sql
-- 启用RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- 允许认证用户读取所有项目
CREATE POLICY "authenticated_users_read_projects"
ON projects
FOR SELECT
TO authenticated
USING (true);

-- 允许认证用户创建项目
CREATE POLICY "authenticated_users_create_projects"
ON projects
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = created_by);

-- 允许创建者和管理员更新项目
CREATE POLICY "creators_and_admins_update_projects"
ON projects
FOR UPDATE
TO authenticated
USING (
  auth.uid() = created_by 
  OR 
  auth.uid() = owner_id
  OR
  public.current_user_is_admin()
);
```

## 📞 需要帮助？

如果以上步骤都无法解决问题：

1. **检查完整的错误日志**
   - 浏览器Console
   - Network响应
   - 服务器日志（如果有访问权限）

2. **提供以下信息**
   - 浏览器控制台的完整错误
   - `/api/projects` 的响应
   - 数据库中projects表的记录数
   - RLS策略配置

3. **临时解决方案**
   - 手动在数据库中创建项目
   - 暂时禁用RLS测试
   - 使用URL参数传递project_id：`/rfqs/new?project_id=xxx`

---

**提示**: 最常见的问题是数据库中没有项目数据。创建第一个项目通常能解决问题！
