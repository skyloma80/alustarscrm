# 询价功能调试指南

## 问题：点击询价按钮没有反应

### 排查步骤

#### 1. 打开浏览器控制台
按 `F12` 打开开发者工具，查看 Console 标签页

#### 2. 刷新页面，查看日志
应该看到以下日志：

```
询价对话框状态: {inquiryDialogOpen: false, disabled: false, ...}
服务分组: [{type: 'freight', label: '物流服务', items: [...]}]
```

#### 3. 点击"询价"按钮，应该看到：
```
点击询价按钮: {type: 'freight', label: '物流服务', ...}
对话框应该打开了
```

#### 4. 对话框打开后，应该看到：
```
对话框状态: {open: true, serviceType: 'freight', ...}
开始加载服务商...
```

### 可能的问题

#### 问题1：没有看到"服务分组"日志
**原因**：Incoterm模板没有加载
**解决**：检查数据库中是否有 `incoterm_cost_templates` 表的数据

**检查SQL**：
```sql
SELECT * FROM incoterm_cost_templates WHERE incoterm_code = 'FOB';
```

#### 问题2：服务分组为空数组 `[]`
**原因**：模板中的费用项没有serviceType分类
**解决**：需要初始化Incoterm模板数据

#### 问题3：点击按钮没有"点击询价按钮"日志
**原因**：按钮可能被禁用（disabled=true）
**解决**：检查 `disabled` 属性的值

#### 问题4：看到日志但对话框不打开
**原因**：Dialog组件可能有问题
**解决**：检查 `@/components/ui/dialog` 组件是否正确安装

### 快速测试

打开浏览器控制台，输入：
```javascript
// 检查组件是否渲染
document.querySelectorAll('button').forEach(btn => {
  if (btn.textContent.includes('询价')) {
    console.log('找到询价按钮:', btn, 'disabled:', btn.disabled)
  }
})
```

### 手动测试对话框

在控制台输入以下代码，强制打开对话框：
```javascript
// 这会触发React状态更新
const buttons = document.querySelectorAll('button');
buttons.forEach(btn => {
  if (btn.textContent.includes('询价')) {
    btn.click();
  }
});
```

### 临时解决方案

如果对话框无法打开，可以使用旧的Toast提示方式：

编辑 `incoterm-cost-breakdown-v2.tsx`：
```typescript
const handleQuoteClick = (group: ServiceGroup) => {
  // 临时方案：显示Toast
  const itemLabels = group.items.map(i => i.label).join('、')
  toast({
    title: "询价功能",
    description: `${group.label}: ${itemLabels}`,
    duration: 3000,
  })
  
  // 原方案：打开对话框
  // setInquiryDialogOpen(true)
  // ...
}
```

### 检查Incoterm模板数据

```sql
-- 查看FOB模板
SELECT * FROM incoterm_cost_templates WHERE incoterm_code = 'FOB';

-- 如果没有数据，插入测试数据
INSERT INTO incoterm_cost_templates (incoterm_code, cost_items) VALUES
('FOB', '{
  "items": [
    {"key": "domestic_freight", "label": "国内运输", "label_en": "Domestic Freight", "required": true},
    {"key": "loading_charges", "label": "装船费", "label_en": "Loading Charges", "required": true},
    {"key": "export_customs_clearance", "label": "出口报关", "label_en": "Export Customs Clearance", "required": true}
  ]
}'::jsonb);
```

### 联系开发者

如果以上步骤都无法解决问题，请提供以下信息：
1. 浏览器控制台的完整日志
2. 浏览器版本
3. 是否有报错信息
4. `disabled` 的值
5. `serviceGroups` 的内容
