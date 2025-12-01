# 纵向Tabs布局指南

## 📋 问题
- 9个tabs在横向显示会很拥挤
- 参考config页面使用纵向侧边栏导航

## ✅ 解决方案

### 布局结构
```tsx
<div className="flex flex-col gap-8 md:flex-row">
  {/* 左侧导航栏 */}
  <aside className="w-full md:w-1/4 lg:w-1/5">
    <nav className="flex flex-col space-y-1">
      {/* 导航按钮 */}
    </nav>
  </aside>

  {/* 右侧内容区域 */}
  <div className="w-full md:w-3/4 lg:w-4/5">
    {/* 根据activeTab显示对应内容 */}
  </div>
</div>
```

### 侧边栏分组
```
SMTP配置
─────────
邮件模板
  ├─ 报价邮件
  ├─ 订单邮件
  ├─ RFQ邮件
  ├─ 询价邮件
  ├─ 发货邮件
  └─ 付款邮件
─────────
系统设置
  ├─ 偏好设置
  └─ 通知设置
```

### 优势
1. **可扩展** - 可以轻松添加更多选项
2. **清晰** - 分组明确，层次清楚
3. **响应式** - 移动端自动折叠为下拉
4. **美观** - 现代侧边栏设计

### 修改要点
1. 移除 `<Tabs>` 和 `<TabsList>` 组件
2. 使用 `<Button>` 组件作为导航项
3. 用 `activeTab` state 控制显示内容
4. 使用条件渲染代替 `<TabsContent>`

### 代码示例
```tsx
// 导航按钮
<Button
  variant={activeTab === "smtp" ? "secondary" : "ghost"}
  className={`justify-start gap-3 ${
    activeTab === "smtp"
      ? "bg-primary/10 text-primary font-semibold"
      : "text-muted-foreground hover:bg-muted"
  }`}
  onClick={() => setActiveTab("smtp")}
>
  <Mail className="h-4 w-4" />
  SMTP配置
</Button>

// 内容显示
{activeTab === "smtp" && (
  <Card>
    {/* SMTP配置内容 */}
  </Card>
)}
```

## 🎨 视觉效果

```
┌─────────────────────────────────────────────┐
│  用户设置                                    │
│  管理您的个人偏好和配置                      │
├────────────┬────────────────────────────────┤
│            │                                │
│ SMTP配置   │   [SMTP Configuration Card]    │
│            │                                │
│ 邮件模板   │   Host: smtp.gmail.com         │
│  报价邮件  │   Port: 587                    │
│  订单邮件  │   ...                          │
│  RFQ邮件   │                                │
│  询价邮件  │                                │
│  发货邮件  │                                │
│  付款邮件  │                                │
│            │                                │
│ 系统设置   │                                │
│  偏好设置  │                                │
│  通知设置  │                                │
│            │                                │
└────────────┴────────────────────────────────┘
```

## 📝 实现步骤

1. **移除旧的Tabs组件**
2. **添加侧边栏导航**
3. **修改内容显示逻辑**
4. **测试响应式布局**

由于文件较大（900+行），建议手动修改或重构。
