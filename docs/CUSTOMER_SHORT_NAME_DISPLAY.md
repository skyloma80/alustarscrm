# 客户简称显示优化

## 📝 问题

在网盘页面和上传对话框中，客户名称可能很长，例如：
- "深圳市华为技术有限公司"
- "广州小米通讯技术有限公司"

在树形导航等 UI 组件中显示时，会占用过多空间，影响用户体验。

---

## ✅ 解决方案

使用客户表的 `short_name`（简称）字段进行显示，保持路径使用完整名称。

### 数据库字段

```sql
-- customers 表
ALTER TABLE "public"."customers"
ADD COLUMN IF NOT EXISTS "short_name" text;

COMMENT ON COLUMN "public"."customers"."short_name" IS '公司简称，用于日常显示和沟通';

CREATE INDEX IF NOT EXISTS "idx_customers_short_name" 
ON "public"."customers" USING btree ("short_name");
```

---

## 🎯 实现逻辑

### 显示原则

| 场景 | 使用字段 | 示例 |
|------|---------|------|
| **树形导航** | `short_name` \|\| `name` | 华为 |
| **下拉列表** | `short_name` \|\| `name` | 华为 |
| **路径预览** | `name` | 深圳市华为技术有限公司 |
| **实际存储路径** | `name` | 深圳市华为技术有限公司/5G项目/... |

**原则**：
- ✅ **显示用简称** - 界面简洁，易读
- ✅ **路径用全称** - 保证唯一性和准确性

---

## 💻 代码实现

### 1. FileTreeNav 组件

```typescript
// 查询时获取 short_name
const { data: customers } = await supabase
  .from('customers')
  .select('id, name, short_name')
  .order('name')

// 显示时优先用简称，路径用全称
return {
  id: `customer-${customer.id}`,
  name: customer.short_name || customer.name,  // 显示简称
  type: 'customer' as const,
  path: customer.name,                         // 路径用全称
  customerId: customer.id,
  children: customerProjects,
}
```

### 2. UploadFileDialog 组件

```typescript
// 查询时获取 short_name
const loadCustomers = async () => {
  const supabase = createClient()
  const { data } = await supabase
    .from('customers')
    .select('id, name, short_name')
    .order('name')
  setCustomers(data || [])
}

// 下拉列表显示简称
<SelectContent>
  {customers.map((customer) => (
    <SelectItem key={customer.id} value={customer.id}>
      {customer.short_name || customer.name}
    </SelectItem>
  ))}
</SelectContent>

// 路径预览仍使用全称
const getPreviewPath = () => {
  const customer = customers.find((c) => c.id === selectedCustomerId)
  if (!customer) return '请选择客户'
  let path = customer.name  // 使用全称
  // ...
}
```

---

## 📊 显示效果对比

### 树形导航

**修改前**：
```
▼ 🏢 深圳市华为技术有限公司
  ▼ 📋 5G基站建设项目
    📁 products
```

**修改后**：
```
▼ 🏢 华为
  ▼ 📋 5G基站建设项目
    📁 products
```

### 上传对话框

**修改前**：
```
客户: [深圳市华为技术有限公司 ▼]
```

**修改后**：
```
客户: [华为 ▼]
```

### 路径预览（保持不变）

```
预览路径:
深圳市华为技术有限公司/5G基站建设项目/products/天线/
```

---

## 🔄 数据迁移建议

### 为现有客户设置简称

```sql
-- 方案 1: 手动设置
UPDATE customers 
SET short_name = '华为' 
WHERE name = '深圳市华为技术有限公司';

UPDATE customers 
SET short_name = '小米' 
WHERE name = '北京小米科技有限责任公司';

-- 方案 2: 批量提取（简单规则）
UPDATE customers 
SET short_name = 
  CASE 
    WHEN name LIKE '%有限公司' 
      THEN REPLACE(REPLACE(name, '有限公司', ''), '有限责任公司', '')
    WHEN name LIKE '%股份' 
      THEN REGEXP_REPLACE(name, '.*?([^省市区]{2,8})(股份|有限|科技|集团).*', '\1')
    ELSE LEFT(name, 10)
  END
WHERE short_name IS NULL;

-- 方案 3: 取公司核心名称（需要手动验证）
-- 深圳市华为技术有限公司 -> 华为
-- 北京小米科技有限责任公司 -> 小米
-- 广州xxx电子商务有限公司 -> xxx电商
```

### 建议流程

1. **新建客户时必填简称**
   - 在客户创建表单中添加 `short_name` 字段
   - 可以自动从公司全称提取建议值
   - 用户可以修改

2. **现有客户逐步完善**
   - 管理员批量设置常用客户的简称
   - 用户在使用过程中发现缺失时补充

3. **验证规则**
   - 简称不能为空
   - 简称建议 2-10 个字符
   - 简称应该具有识别性

---

## 🎨 UI 优化建议

### 1. 客户表单

```tsx
<FormField
  control={form.control}
  name="name"
  render={({ field }) => (
    <FormItem>
      <FormLabel>公司全称 *</FormLabel>
      <FormControl>
        <Input 
          placeholder="深圳市华为技术有限公司" 
          {...field}
          onChange={(e) => {
            field.onChange(e)
            // 自动建议简称
            suggestShortName(e.target.value)
          }}
        />
      </FormControl>
    </FormItem>
  )}
/>

<FormField
  control={form.control}
  name="short_name"
  render={({ field }) => (
    <FormItem>
      <FormLabel>公司简称 *</FormLabel>
      <FormControl>
        <Input 
          placeholder="华为" 
          {...field} 
        />
      </FormControl>
      <FormDescription>
        用于界面显示，建议2-10个字符
      </FormDescription>
    </FormItem>
  )}
/>
```

### 2. 简称建议函数

```typescript
function suggestShortName(fullName: string): string {
  // 移除常见后缀
  let suggested = fullName
    .replace(/有限公司$/, '')
    .replace(/有限责任公司$/, '')
    .replace(/股份有限公司$/, '')
    .replace(/集团$/, '')
    .replace(/科技$/, '')
  
  // 移除地区前缀
  suggested = suggested.replace(/^(北京|上海|广州|深圳|杭州|成都|武汉|西安|南京|苏州|重庆|天津|青岛|大连|厦门|宁波|珠海|佛山|东莞|中山|惠州|江门|汕头)(市)?/, '')
  
  // 限制长度
  if (suggested.length > 10) {
    suggested = suggested.substring(0, 10)
  }
  
  return suggested
}
```

---

## ✨ 优势

1. **界面简洁**
   - 树形导航更紧凑
   - 下拉列表更易读
   - 减少横向滚动

2. **保持准确性**
   - 实际路径使用完整名称
   - 不影响文件存储
   - 保证唯一性

3. **用户友好**
   - 常用简称易于识别
   - 减少阅读负担
   - 提升操作效率

4. **灵活性**
   - 简称可自定义
   - 支持别名、昵称
   - 适应不同场景

---

## 🚀 扩展应用

这个模式可以应用到其他实体：

### 供应商简称

```sql
ALTER TABLE "public"."suppliers"
ADD COLUMN IF NOT EXISTS "short_name" text;
```

### 项目简称

```sql
ALTER TABLE "public"."projects"
ADD COLUMN IF NOT EXISTS "short_name" text;

-- 示例
-- 全称: "5G基站天线产品研发及批量采购项目"
-- 简称: "5G基站项目"
```

---

## 📋 检查清单

完成以下步骤确保功能正常：

- [x] 数据库已添加 `short_name` 字段
- [x] FileTreeNav 组件已更新
- [x] UploadFileDialog 组件已更新
- [ ] 客户表单添加简称字段
- [ ] 为现有客户设置简称
- [ ] 测试树形导航显示
- [ ] 测试上传对话框显示
- [ ] 测试路径生成正确性

---

**更新时间**: 2024-12-02  
**版本**: v1.0.0  
**状态**: ✅ 已实现基础功能
