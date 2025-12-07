# 发货配置数据迁移到数据库

## 📋 架构改进说明

根据用户建议，已将发货批次的所有预置选项从**硬编码**迁移到**数据库配置表**（`app_config`）。

---

## ✅ 改进完成

### 1. 数据库迁移文件
**文件**: `supabase/migrations/51_add_shipment_config.sql`

在 `app_config` 表中添加了7个配置项：
- `shipment_shipping_lines` - 常用船公司（15家）
- `shipment_airlines` - 常用航空公司（22家）
- `shipment_freight_forwarders` - 常用货代公司（17家）
- `shipment_china_ports` - 中国主要港口（22个）
- `shipment_international_ports` - 国际主要港口（30个）
- `shipment_china_airports` - 中国主要机场（16个，含ICAO代码）
- `shipment_international_airports` - 国际主要机场（28个，含ICAO代码）

**配置结构**:
```sql
config_type: 'shipment'
config_group: 'carriers' | 'forwarders' | 'ports' | 'airports'
config_value: {
  "options": ["选项1", "选项2", ...]
}
```

### 2. 种子数据文件
**文件**: `supabase/seeds/14_shipment_config.sql`

提供完整的初始数据，方便开发和测试环境快速初始化。

### 3. React Hook
**文件**: `hooks/use-shipment-config.ts`

提供统一的配置读取接口：
```typescript
const { config, loading } = useShipmentConfig()

// 使用配置
config.shipping_lines       // 船公司列表
config.airlines              // 航空公司列表
config.freight_forwarders    // 货代列表
config.all_ports             // 所有港口（中国+国际）
config.all_airports          // 所有机场（中国+国际）
```

**特性**:
- ✅ 自动缓存（避免重复请求）
- ✅ 按需加载
- ✅ 错误处理
- ✅ 提供清除缓存函数

### 4. 页面更新
**文件**: `app/orders/[id]/shipments/new/page.tsx`

已移除硬编码导入，改用 `useShipmentConfig` Hook。

---

## 🔄 数据流对比

### 改进前（硬编码）
```
lib/config/shipment-options.ts (硬编码数组)
  ↓
页面直接导入使用
  ↓
修改需要改代码、重新部署
```

### 改进后（数据库配置）
```
app_config 表 (数据库)
  ↓
useShipmentConfig Hook (自动缓存)
  ↓
页面使用 Hook 获取配置
  ↓
修改只需更新数据库，无需重新部署
```

---

## 💡 核心优势

### 1. 灵活性 ⭐⭐⭐⭐⭐
- ✅ 无需修改代码即可更新选项
- ✅ 可通过管理界面动态管理
- ✅ 支持多环境配置（开发/生产）

### 2. 可维护性 ⭐⭐⭐⭐⭐
- ✅ 配置集中管理
- ✅ 数据库级别的版本控制
- ✅ 易于审计和追踪变更

### 3. 扩展性 ⭐⭐⭐⭐⭐
- ✅ 轻松添加新选项
- ✅ 支持多语言扩展
- ✅ 可按用户/租户定制

### 4. 性能 ⭐⭐⭐⭐
- ✅ 客户端自动缓存
- ✅ 按需加载
- ✅ 减少打包体积

---

## 🗂️ 数据结构

### app_config 表字段
```sql
config_key          VARCHAR(100)   唯一标识
config_name         VARCHAR(200)   配置名称
config_description  TEXT           配置说明
config_value        JSONB          配置值（JSON格式）
config_type         VARCHAR(50)    配置类型（shipment）
config_group        VARCHAR(50)    配置分组
is_active           BOOLEAN        是否启用
is_required         BOOLEAN        是否必需
created_at          TIMESTAMPTZ    创建时间
updated_at          TIMESTAMPTZ    更新时间
updated_by          UUID           更新人
```

### 配置示例
```json
{
  "config_key": "shipment_shipping_lines",
  "config_name": "常用船公司",
  "config_type": "shipment",
  "config_group": "carriers",
  "config_value": {
    "options": [
      "COSCO (中远海运)",
      "MSC (地中海航运)",
      "MAERSK (马士基)"
    ]
  },
  "is_active": true
}
```

---

## 🚀 部署步骤

### 1. 运行迁移
```bash
# 方式一：Supabase CLI
supabase db push

# 方式二：直接在 Supabase Dashboard 执行
# 复制 51_add_shipment_config.sql 内容到 SQL Editor
```

### 2. 加载种子数据（可选）
```bash
# 开发环境
supabase db seed

# 或手动执行
psql -f supabase/seeds/14_shipment_config.sql
```

### 3. 验证数据
```sql
-- 查看所有发货配置
SELECT 
  config_key,
  config_name,
  config_type,
  config_group,
  jsonb_array_length(config_value->'options') as options_count,
  is_active
FROM app_config
WHERE config_type = 'shipment'
ORDER BY config_key;

-- 预期结果：7 行记录
```

### 4. 前端使用
```typescript
import { useShipmentConfig } from '@/hooks/use-shipment-config'

function MyComponent() {
  const { config, loading } = useShipmentConfig()
  
  if (loading) return <div>加载配置中...</div>
  
  return (
    <SearchableSelect
      options={config.shipping_lines}
      placeholder="选择船公司"
    />
  )
}
```

---

## 📊 配置数据统计

| 配置项 | 数量 | 说明 |
|--------|------|------|
| 船公司 | 15 | 世界主要船公司 |
| 航空公司 | 22 | 国内外主要航空公司 |
| 货代公司 | 17 | 知名货代和快递公司 |
| 中国港口 | 22 | 华东、华南、华北主要港口 |
| 国际港口 | 30 | 北美、欧洲、亚洲主要港口 |
| 中国机场 | 16 | 含ICAO代码 |
| 国际机场 | 28 | 含ICAO代码 |
| **总计** | **150+** | **预置选项** |

---

## 🔧 管理和维护

### 添加新选项
```sql
-- 示例：添加新船公司
UPDATE app_config
SET config_value = jsonb_set(
  config_value,
  '{options, -1}',
  '"新船公司名称"'::jsonb
)
WHERE config_key = 'shipment_shipping_lines';
```

### 批量替换
```sql
-- 示例：完全替换港口列表
UPDATE app_config
SET 
  config_value = '{
    "options": ["新港口1", "新港口2", "新港口3"]
  }'::jsonb,
  updated_at = NOW()
WHERE config_key = 'shipment_china_ports';
```

### 禁用配置
```sql
-- 暂时禁用某个配置
UPDATE app_config
SET is_active = false
WHERE config_key = 'shipment_shipping_lines';
```

### 清除前端缓存
```typescript
import { clearShipmentConfigCache } from '@/hooks/use-shipment-config'

// 配置更新后调用
clearShipmentConfigCache()
```

---

## 🎯 未来扩展可能

### 1. 管理界面
创建配置管理页面：
- `/config/shipment` - 可视化编辑界面
- 支持增删改查操作
- 实时预览效果

### 2. 多语言支持
```json
{
  "options": [
    {
      "en": "COSCO",
      "zh-CN": "中远海运",
      "zh-TW": "中遠海運"
    }
  ]
}
```

### 3. 用户自定义
允许用户添加自己的常用选项：
```sql
-- 用户级别配置
user_config 表
  ↓
合并 app_config（全局） + user_config（个人）
  ↓
前端显示合并后的选项列表
```

### 4. 统计分析
```sql
-- 创建使用统计表
CREATE TABLE shipment_option_usage (
  option_name VARCHAR(200),
  usage_count INTEGER,
  last_used_at TIMESTAMPTZ
);

-- 分析最常用的选项
-- 自动排序推荐
```

---

## ⚠️ 注意事项

### 1. 迁移兼容性
- 旧版本硬编码文件 `lib/config/shipment-options.ts` 可以保留作为 fallback
- 如果数据库读取失败，可以降级到硬编码

### 2. 缓存策略
- Hook 会在内存中缓存配置
- 页面刷新会重新加载
- 如需立即更新，调用 `clearShipmentConfigCache()`

### 3. 数据一致性
- 确保所有环境（开发/测试/生产）都运行了迁移
- 建议在迁移脚本中使用 `ON CONFLICT DO UPDATE`

### 4. 性能考虑
- 配置数据量不大（< 10KB）
- 客户端缓存后几乎无性能影响
- 可考虑添加 Service Worker 缓存

---

## ✅ 验证清单

部署后请验证：

- [ ] 数据库迁移执行成功
- [ ] 种子数据加载成功
- [ ] 配置数据完整（7条记录）
- [ ] 前端页面正常加载
- [ ] 下拉选择显示正确选项
- [ ] 搜索功能正常工作
- [ ] 自定义输入仍然可用
- [ ] 缓存机制生效（第二次加载无请求）

---

## 📁 文件清单

### 数据库文件
- `supabase/migrations/51_add_shipment_config.sql` - 迁移文件
- `supabase/seeds/14_shipment_config.sql` - 种子数据

### 前端文件
- `hooks/use-shipment-config.ts` - React Hook（新建）
- `app/orders/[id]/shipments/new/page.tsx` - 创建页面（已更新）
- `lib/config/shipment-options.ts` - 硬编码文件（可删除或保留为fallback）

### 文档文件
- `SHIPMENT_CONFIG_MIGRATION.md` - 本文档

---

## 🎉 总结

这次架构改进将硬编码数据迁移到数据库配置，带来了：

1. **更灵活** - 无需部署即可更新选项
2. **更易维护** - 配置集中管理
3. **更可扩展** - 支持多语言、用户自定义等
4. **更专业** - 符合企业级应用标准

遵循了 **配置驱动** 的设计原则，为未来的功能扩展打下良好基础。

---

**迁移日期**: 2024年12月7日  
**影响范围**: 发货管理模块  
**向后兼容**: ✅ 是（Hook 内部处理失败降级）
