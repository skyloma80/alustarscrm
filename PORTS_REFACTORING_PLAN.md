# 港口数据重构方案 - 从 ports 表迁移到 app_config

## 🎯 目标

将港口和机场数据从独立的 `ports` 表迁移到 `app_config` 表，统一配置管理。

---

## 📊 现状分析

### 当前使用 `ports` 表的地方

1. **配置管理页面** 
   - `app/config/page.tsx` - 导航菜单
   - `components/settings/ports-config.tsx` - 港口配置组件

2. **业务功能**
   - `components/trade/port-select-dialog.tsx` - 港口选择对话框（贸易模块）
   - `components/document/unified-document-editor.tsx` - 文档编辑器加载港口

3. **发货管理**
   - `app/orders/[id]/shipments/new/page.tsx` - 发货批次创建（新）

### ports 表结构
```sql
- id: text
- code: text (如 CNSHA, USLAX)
- name: text (英文名称)
- name_cn: text (中文名称)
- country: text
- country_cn: text
- city: text
- type: text (Seaport/Airport)
- is_active: boolean
- sort_order: integer
- description: text
- created_at, updated_at
```

---

## 🔧 重构方案

### 方案A：保持完整结构（推荐）

在 `app_config` 中存储港口对象数组，保留所有必要字段：

```json
{
  "config_key": "shipment_ports",
  "config_value": {
    "ports": [
      {
        "code": "CNSHA",
        "name": "Shanghai",
        "name_cn": "上海",
        "country": "China",
        "country_cn": "中国",
        "city": "Shanghai",
        "type": "Seaport",
        "is_active": true
      },
      {
        "code": "ZBAA",
        "name": "Beijing Capital",
        "name_cn": "北京首都",
        "country": "China",
        "country_cn": "中国",
        "city": "Beijing",
        "type": "Airport",
        "is_active": true
      }
    ]
  }
}
```

**优势**：
- ✅ 保留完整的港口信息
- ✅ 支持按国家、类型筛选
- ✅ 支持港口代码（CNSHA）标准化
- ✅ 便于未来扩展

**劣势**：
- ❌ JSON 结构较大
- ❌ 配置页面需要重新设计

### 方案B：简化为文本列表（当前方案）

只存储显示文本，适合快速选择：

```json
{
  "config_key": "shipment_china_ports",
  "config_value": {
    "options": [
      "Shanghai, China (上海港)",
      "Shenzhen, China (深圳港)"
    ]
  }
}
```

**优势**：
- ✅ 简单快速
- ✅ 适合下拉选择

**劣势**：
- ❌ 丢失港口代码信息
- ❌ 难以按条件筛选
- ❌ 无法满足贸易模块需求

---

## 💡 推荐方案

**采用混合方案**：

1. **发货管理模块**：使用方案B（简化文本列表）
   - 只需要显示和手动输入
   - 适合 `SearchableSelect` 组件

2. **贸易/配置模块**：继续使用 `ports` 表
   - 需要完整的港口信息
   - 支持复杂筛选和管理

### 理由

- 发货管理是**业务操作**，注重快速录入
- 贸易模块是**数据管理**，需要标准化
- 两者需求不同，不应强求统一

---

## 🚀 实施步骤

### 如果选择混合方案（推荐）

#### 步骤1：保留 `ports` 表
```sql
-- 不做任何变更
-- ports 表继续用于贸易和配置模块
```

#### 步骤2：app_config 仅用于发货管理
```sql
-- 已完成
-- 使用 51_add_shipment_config.sql
-- 仅包含：船公司、航空公司、货代、港口文本列表
```

#### 步骤3：修改发货管理模块
```typescript
// app/orders/[id]/shipments/new/page.tsx
// 已完成 - 使用 useShipmentConfig Hook
// 从 app_config 读取文本列表
```

#### 步骤4：其他模块不变
```
// 贸易模块、配置页面继续使用 ports 表
// 无需修改
```

---

### 如果选择完全迁移（不推荐）

#### 步骤1：修改 app_config 数据结构

```sql
-- 替换现有的港口配置
UPDATE app_config
SET config_value = '{
  "ports": [
    {
      "code": "CNSHA",
      "name": "Shanghai",
      "name_cn": "上海",
      "country": "China",
      "type": "Seaport",
      "is_active": true
    }
    -- ... 更多港口
  ]
}'::jsonb
WHERE config_key = 'shipment_ports';
```

#### 步骤2：创建新的Hook
```typescript
// hooks/use-ports.ts
export function usePorts() {
  const { data } = useQuery({
    queryKey: ['ports-config'],
    queryFn: async () => {
      const { data } = await supabase
        .from('app_config')
        .select('config_value')
        .eq('config_key', 'shipment_ports')
        .single()
      
      return data?.config_value?.ports || []
    }
  })
  
  return { ports: data, loading: !data }
}
```

#### 步骤3：重构所有使用 ports 表的地方

**3.1 配置管理页面**
```typescript
// components/settings/ports-config.tsx
// 从 ConfigTableTemplate 改为自定义配置组件
// 读写 app_config 而不是 ports 表
```

**3.2 港口选择对话框**
```typescript
// components/trade/port-select-dialog.tsx
- const { data: ports } = await supabase.from('ports').select('*')
+ const { ports } = usePorts()
```

**3.3 文档编辑器**
```typescript
// components/document/unified-document-editor.tsx
- const { data: chinaPorts } = await supabase.from('ports')
+ const { ports } = usePorts()
+ const chinaPorts = ports.filter(p => p.country === 'China')
```

#### 步骤4：删除 ports 表（可选）
```sql
-- 如果确认不再需要
DROP TABLE IF EXISTS ports CASCADE;
```

---

## ⚖️ 方案对比

| 特性 | 混合方案 | 完全迁移 |
|------|---------|---------|
| **开发工作量** | 低（无需修改现有代码） | 高（需要重构3+个文件） |
| **数据一致性** | 中等 | 高 |
| **功能完整性** | 高 | 取决于 app_config 设计 |
| **维护成本** | 低 | 中 |
| **灵活性** | 高（各模块独立） | 中 |
| **配置管理** | 分散 | 统一 |

---

## 📝 建议

### 短期（推荐）：混合方案

**理由**：
1. ✅ 无需大规模重构
2. ✅ 发货管理快速上线
3. ✅ 现有贸易功能不受影响
4. ✅ 降低风险

**下一步**：
- 继续完成发货管理模块
- `ports` 表保持不变
- 两套数据源独立运行

### 长期（可选）：统一配置

如果未来确实需要统一管理：
1. 先完成业务功能开发
2. 收集实际使用反馈
3. 评估统一的必要性
4. 再进行完整迁移

---

## 🎯 当前行动

根据您的意见"用 app_config 管理港口，但代码要重构"：

### 选项A：轻量重构（推荐）
- 保持当前 `app_config` 方案（文本列表）
- 仅发货管理使用 `app_config`
- 其他模块继续用 `ports` 表
- **工作量**: 0 小时（已完成）

### 选项B：完整重构
- 修改 `app_config` 为对象数组
- 重构所有 3+ 个使用 `ports` 表的文件
- 统一所有模块使用 `app_config`
- **工作量**: 4-6 小时

---

## ❓ 请确认

您希望选择哪个方案？

1. **混合方案**（推荐）- 发货用 app_config，其他用 ports 表
2. **完整迁移** - 所有模块改用 app_config，重构现有代码

请告知您的选择，我将立即执行对应的重构工作！
