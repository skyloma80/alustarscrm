# 📦 发货管理页面优化建议

## 🎯 当前问题

### 1. 使用旧的类型定义
**文件**: `app/orders/[id]/shipments/new/page.tsx`

**问题**：
- ❌ 使用 `CONTAINER_TYPE_LABELS` 从旧的类型文件
- ❌ 港口使用 `shipmentConfig.all_ports`（对象数组）直接传给 SearchableSelect
- ❌ 机场使用 `shipmentConfig.all_airports`（对象数组）直接传给 SearchableSelect

**影响**：
- 港口和机场现在是结构化数据，但页面期望字符串数组
- 需要使用格式化后的选项：`port_options` 和 `airport_options`

---

## ✅ 优化方案

### 方案1：使用常量 + 格式化选项（推荐）

**集装箱类型** - 改用常量
```typescript
// 旧代码
import { CONTAINER_TYPE_LABELS } from "@/lib/types/order-management"

<Select>
  {Object.entries(CONTAINER_TYPE_LABELS).map(([value, label]) => (
    <SelectItem key={value} value={value}>{label}</SelectItem>
  ))}
</Select>

// 新代码
import { CONTAINER_TYPES } from '@/lib/constants/trade-standards'

<Select>
  {CONTAINER_TYPES.map(ct => (
    <SelectItem key={ct.code} value={ct.code}>
      {ct.name_cn} ({ct.capacity})
    </SelectItem>
  ))}
</Select>
```

**港口和机场** - 使用格式化选项
```typescript
// 旧代码（错误）
<SearchableSelect
  options={shipmentConfig.all_ports}  // ❌ 对象数组
  ...
/>

// 新代码（正确）
<SearchableSelect
  options={shipmentConfig.port_options}  // ✅ 格式化字符串数组
  // ["CNSHA - Shanghai (上海港)", ...]
  ...
/>
```

---

## 🔧 具体修改

### 1. 更新导入
```typescript
// app/orders/[id]/shipments/new/page.tsx

// 删除
import { 
  TRANSPORT_MODE_LABELS, 
  CONTAINER_TYPE_LABELS,  // ❌ 删除
  BL_TYPE_LABELS 
} from "@/lib/types/order-management"

// 添加
import { CONTAINER_TYPES } from '@/lib/constants/trade-standards'
```

### 2. 修改集装箱类型下拉
```typescript
<Label>柜型</Label>
<Select
  value={formData.container_type}
  onValueChange={(v) => setFormData({ ...formData, container_type: v as ContainerType })}
>
  <SelectTrigger>
    <SelectValue placeholder="选择柜型" />
  </SelectTrigger>
  <SelectContent>
    {CONTAINER_TYPES.map(ct => (
      <SelectItem key={ct.code} value={ct.code}>
        {ct.name_cn} - {ct.capacity}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

### 3. 修改港口选择
```typescript
// 起运港
<Label>{transportMode === 'air' ? '起飞机场' : '起运港'}</Label>
<SearchableSelect
  value={formData.port_of_loading}
  onValueChange={(v) => setFormData({ ...formData, port_of_loading: v })}
  options={
    transportMode === 'air' 
      ? shipmentConfig.airport_options  // ✅ 使用格式化选项
      : shipmentConfig.port_options     // ✅ 使用格式化选项
  }
  placeholder={`选择或输入${transportMode === 'air' ? '机场' : '港口'}`}
  searchPlaceholder={`搜索${transportMode === 'air' ? '机场' : '港口'}...`}
  emptyText={`未找到匹配的${transportMode === 'air' ? '机场' : '港口'}`}
/>

// 目的港
<Label>{transportMode === 'air' ? '到达机场' : '目的港'}</Label>
<SearchableSelect
  value={formData.port_of_discharge}
  onValueChange={(v) => setFormData({ ...formData, port_of_discharge: v })}
  options={
    transportMode === 'air' 
      ? shipmentConfig.airport_options  // ✅ 使用格式化选项
      : shipmentConfig.port_options     // ✅ 使用格式化选项
  }
  placeholder={`选择或输入${transportMode === 'air' ? '机场' : '港口'}`}
  searchPlaceholder={`搜索${transportMode === 'air' ? '机场' : '港口'}...`}
  emptyText={`未找到匹配的${transportMode === 'air' ? '机场' : '港口'}`}
/>
```

### 4. 其他配置项检查

**货代公司** - 已正确使用
```typescript
<SearchableSelect
  options={shipmentConfig.freight_forwarders}  // ✅ 字符串数组
  ...
/>
```

**航空公司** - 需要添加
```typescript
{transportMode === 'air' && (
  <div>
    <Label>航空公司</Label>
    <SearchableSelect
      options={shipmentConfig.airlines}  // ✅ 字符串数组
      placeholder="选择或输入航空公司"
      ...
    />
  </div>
)}
```

---

## 📊 配置数据对比

### 当前页面使用的配置

| 配置项 | 当前数据源 | 应使用 | 类型 |
|--------|-----------|--------|------|
| **集装箱类型** | `CONTAINER_TYPE_LABELS` | ❌ → **常量** | 对象数组 |
| **船公司** | `shipmentConfig.shipping_lines` | ✅ 正确 | 字符串数组 |
| **航空公司** | 未使用 | ⚠️ 添加 | 字符串数组 |
| **货代** | `shipmentConfig.freight_forwarders` | ✅ 正确 | 字符串数组 |
| **港口** | `shipmentConfig.all_ports` | ❌ → **port_options** | 格式化字符串 |
| **机场** | `shipmentConfig.all_airports` | ❌ → **airport_options** | 格式化字符串 |

---

## 🎉 优化后的效果

### 1. **集装箱类型**
```
显示：20英尺普通柜 - 28 CBM
      40英尺普通柜 - 58 CBM
      40英尺高柜 - 68 CBM

来源：常量（无数据库查询）⚡
```

### 2. **港口选择**
```
显示：CNSHA - Shanghai (上海港)
      USLAX - Los Angeles (洛杉矶)
      NLRTM - Rotterdam (鹿特丹)

来源：app_config（缓存后立即响应）
特点：标准化港口代码 + 中英文名称
```

### 3. **机场选择**
```
显示：ZBAA - Beijing Capital (北京首都)
      KLAX - Los Angeles (洛杉矶)
      EGLL - London Heathrow (伦敦希思罗)

来源：app_config（缓存后立即响应）
特点：ICAO代码 + 中英文名称
```

---

## 🚀 实施步骤

### 步骤1：执行数据库迁移
```bash
# 在 Supabase Dashboard 执行
supabase/migrations/51_add_shipment_config.sql
```

### 步骤2：修改发货页面
```bash
# 修改文件
app/orders/[id]/shipments/new/page.tsx

# 需要修改的地方：
1. 导入语句（添加 CONTAINER_TYPES）
2. 集装箱类型下拉（3处）
3. 港口选择（2处）
4. 机场选择（2处）
5. 添加航空公司选择（可选）
```

### 步骤3：测试验证
```
1. 创建发货批次
2. 选择海运 → 检查港口列表
3. 选择空运 → 检查机场列表
4. 选择集装箱类型 → 查看容量显示
5. 验证配置缓存机制
```

---

## ⚠️ 重要提醒

### 数据格式说明

**港口格式**：
```
存储值：完整字符串 "CNSHA - Shanghai (上海港)"
显示：CNSHA - Shanghai (上海港)
用途：用户选择后保存到 shipments.port_of_loading
```

**解析港口代码**（如需要）：
```typescript
// 从完整字符串提取港口代码
const portCode = formData.port_of_loading.split(' - ')[0]  // "CNSHA"
```

---

## 📋 修改清单

- [ ] 执行数据库迁移 `51_add_shipment_config.sql`
- [ ] 更新导入语句
- [ ] 修改集装箱类型下拉
- [ ] 修改起运港选择
- [ ] 修改目的港选择
- [ ] 添加航空公司选择（可选）
- [ ] 测试海运流程
- [ ] 测试空运流程
- [ ] 验证配置缓存

---

## 💡 未来优化建议

1. **港口搜索增强**
   - 支持按港口代码搜索（CNSHA）
   - 支持按城市搜索（Shanghai）
   - 支持按国家筛选

2. **航线推荐**
   - 根据起运港自动推荐常用目的港
   - 记录历史常用航线

3. **集装箱推荐**
   - 根据货物体积自动推荐柜型
   - 显示装柜率

4. **配置管理UI**
   - 开发可视化的配置管理页面
   - 支持在线添加/编辑港口和机场

---

**优化优先级**: ⭐⭐⭐⭐⭐ 高  
**预计工作量**: 30-45 分钟  
**影响范围**: 发货管理页面  
**依赖**: 已完成的 app_config 迁移和 Hook 优化
