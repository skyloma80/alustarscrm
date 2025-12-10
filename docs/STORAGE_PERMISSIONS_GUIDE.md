# 网盘权限设计指南

## 📋 权限需求

### 基本需求
- ✅ **查看**：所有登录用户可以查看所有文件
- ✅ **上传**：所有登录用户可以上传新文件
- ✅ **删除**：只有创建者可以删除自己的文件
- ⚠️ **覆盖**：只有创建者可以覆盖自己的文件

## 🎯 当前实现方案

### 权限策略（migration 73）

```sql
-- 1. 读取：公开（所有人可看）
CREATE POLICY "Allow authenticated users to read all files"
FOR SELECT TO authenticated
USING (bucket_id = 'documents');

-- 2. 上传：公开（所有人可上传新文件）
CREATE POLICY "Allow authenticated users to upload files"
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'documents' AND auth.uid() IS NOT NULL);

-- 3. 更新：仅创建者
CREATE POLICY "Allow users to update their own files"
FOR UPDATE TO authenticated
USING (auth.uid() = owner);

-- 4. 删除：仅创建者（覆盖上传需要此权限）
CREATE POLICY "Allow users to delete their own files"
FOR DELETE TO authenticated
USING (auth.uid() = owner);
```

## ⚠️ 覆盖上传的问题

### 技术原理

Supabase Storage 的覆盖上传实际上是：
```typescript
// ❌ upsert: true 需要 DELETE 权限
await supabase.storage
  .from('documents')
  .upload(path, file, {
    upsert: true  // 先删除旧文件，再上传新文件
  })
```

**结论**：如果只有创建者能删除，那就只有创建者能覆盖自己的文件。

### 用户体验影响

#### 场景1：用户A上传文件
```
用户A: 上传 customer-list.xlsx → ✅ 成功
用户A: 再次上传同名文件 → ✅ 覆盖成功（因为是创建者）
```

#### 场景2：用户B尝试覆盖用户A的文件
```
用户B: 查看 customer-list.xlsx → ✅ 可以查看
用户B: 上传同名文件覆盖 → ❌ 失败（没有删除权限）
```

## 🔀 两种解决方案

### 方案A：严格控制（当前实现，推荐）

**优点**：
- ✅ 数据安全，防止误删/误改
- ✅ 明确责任，每个文件有唯一所有者
- ✅ 适合正式业务文档管理

**缺点**：
- ❌ 协作不便，无法覆盖他人的文件
- ❌ 需要先删除再上传

**使用场景**：
- 正式商业文档（PI、CI、合同等）
- 财务凭证
- 法律文件

### 方案B：宽松协作

**修改策略**：
```sql
-- 删除权限：所有人可删除（不推荐）
CREATE POLICY "Allow all authenticated users to delete files"
FOR DELETE TO authenticated
USING (bucket_id = 'documents');
```

**优点**：
- ✅ 协作方便，任何人都可以覆盖更新
- ✅ 适合团队共享文档

**缺点**：
- ❌ 数据不安全，容易误删
- ❌ 无法追踪责任
- ❌ 恶意操作风险

**使用场景**：
- 团队协作文档
- 临时工作文件
- 内部参考资料

## 💡 推荐的用户交互设计

### 方案A的UI优化

#### 1. 上传时检测重名文件

```typescript
// 前端检测
const checkFileExists = async (path: string) => {
  const { data } = await supabase.storage
    .from('documents')
    .list(directory, { search: fileName })
  
  if (data && data.length > 0) {
    const existingFile = data[0]
    const isOwner = existingFile.owner === currentUser.id
    
    if (!isOwner) {
      // 提示用户：文件已存在且不是你创建的
      return {
        exists: true,
        canOverwrite: false,
        message: '该文件已存在，你没有覆盖权限。建议：\n1. 重命名文件\n2. 联系文件创建者删除'
      }
    } else {
      // 提示用户：是否覆盖
      return {
        exists: true,
        canOverwrite: true,
        message: '文件已存在，是否覆盖？'
      }
    }
  }
}
```

#### 2. 文件列表显示所有者

```tsx
<Table>
  <TableHeader>
    <TableRow>
      <TableHead>文件名</TableHead>
      <TableHead>大小</TableHead>
      <TableHead>上传者</TableHead>
      <TableHead>操作</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    {files.map(file => (
      <TableRow key={file.id}>
        <TableCell>{file.name}</TableCell>
        <TableCell>{formatSize(file.size)}</TableCell>
        <TableCell>
          {file.owner === currentUser.id ? '我' : file.ownerName}
        </TableCell>
        <TableCell>
          {file.owner === currentUser.id && (
            <Button onClick={() => deleteFile(file.id)}>删除</Button>
          )}
        </TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>
```

#### 3. 重命名建议

```typescript
// 自动重命名避免冲突（包含时间戳和用户名）
const generateUniqueName = (originalName: string, userName: string) => {
  const timestamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0].replace('T', '_')
  const [name, ext] = originalName.split('.')
  const safeUserName = userName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')
  return `${name}_${timestamp}_${safeUserName}.${ext}`
}

// 示例：
// contract.pdf → contract_20251210_115300_张三.pdf
// customer-list.xlsx → customer-list_20251210_115300_李四.xlsx
```

**重命名格式说明**：
- `原文件名_时间戳_用户名.扩展名`
- 时间戳格式：`YYYYMMDD_HHMMSS`
- 用户名：优先使用 full_name，回退到 email 前缀
- 特殊字符自动转为下划线

## 🔧 实现步骤

### 1. 应用迁移

```bash
# 应用新的权限策略
supabase migration up

# 或手动执行
psql -f supabase/migrations/73_storage_permissions_shared_read.sql
```

### 2. 验证权限

```sql
-- 查看当前策略
SELECT policyname, cmd, qual 
FROM pg_policies 
WHERE tablename = 'objects' AND schemaname = 'storage';
```

### 3. 前端适配

**文件**: `lib/supabase/storage.ts`

```typescript
/**
 * 上传文件（带重名检测）
 */
export async function uploadFileWithCheck(
  path: string,
  file: File,
  options?: { upsert?: boolean; autoRename?: boolean }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('未登录')
  
  // 检查文件是否存在
  const directory = path.split('/').slice(0, -1).join('/')
  const fileName = path.split('/').pop()
  
  const { data: existing } = await supabase.storage
    .from('documents')
    .list(directory, { search: fileName })
  
  if (existing && existing.length > 0) {
    const existingFile = existing[0]
    
    // 检查是否有权限覆盖
    if (existingFile.owner !== user.id && options?.upsert) {
      throw new Error('该文件不是你创建的，无法覆盖。建议重命名文件。')
    }
  }
  
  // 上传文件
  return await supabase.storage
    .from('documents')
    .upload(path, file, options)
}
```

## 📊 权限矩阵

| 操作 | 自己的文件 | 他人的文件 |
|------|-----------|-----------|
| 查看 | ✅ | ✅ |
| 下载 | ✅ | ✅ |
| 上传新文件 | ✅ | ✅ |
| 覆盖 | ✅ | ❌ |
| 删除 | ✅ | ❌ |
| 更新元数据 | ✅ | ❌ |

## 🔐 安全建议

1. **关键文档的特殊保护**
   - PI、CI、合同等关键文档应使用独立的 bucket
   - 设置更严格的权限（如：只读，只有管理员能删除）

2. **审计日志**
   - 记录所有文件操作（上传、删除、覆盖）
   - 便于追踪和恢复

3. **版本控制**
   - 对于重要文件，保存历史版本
   - 覆盖时自动备份旧版本

4. **定期备份**
   - 定期备份整个 Storage
   - 防止意外数据丢失

## 🎯 最终建议

**采用方案A（严格控制）**，并配合以下措施：

1. ✅ **UI提示**：上传前检测重名，给出清晰提示
2. ✅ **自动重命名**：建议用户重命名而不是覆盖
3. ✅ **显示所有者**：文件列表显示创建者
4. ✅ **操作权限提示**：删除按钮只对创建者显示
5. ✅ **协作流程**：需要覆盖时，联系创建者或管理员

这样既保证了数据安全，又提供了清晰的用户体验！

## 📁 相关文件

- `supabase/migrations/73_storage_permissions_shared_read.sql` - 权限策略
- `lib/supabase/storage.ts` - 存储工具函数
- `components/files/file-list.tsx` - 文件列表UI
- `docs/STORAGE_PERMISSIONS_GUIDE.md` - 本文档
