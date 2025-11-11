# 导航更新说明

## 用户菜单改进

已在 Header 组件中添加用户下拉菜单，包含以下功能：

### 桌面端（用户头像下拉菜单）

点击右上角用户头像，显示下拉菜单：

```
┌─────────────────────────┐
│ User Account            │
│ user@example.com        │
├─────────────────────────┤
│ 👤 User Settings        │
│ 🗄️  System Settings     │
├─────────────────────────┤
│ 🚪 Logout               │
└─────────────────────────┘
```

**菜单项**：
1. **User Settings** - 个人设置（SMTP、邮件模板、偏好等）
   - 路径：`/settings/user-settings`
   - 图标：User
   
2. **System Settings** - 系统配置（配置表管理）
   - 路径：`/settings`
   - 图标：Database
   
3. **Logout** - 退出登录
   - 功能：调用 Supabase 登出
   - 样式：红色文字（destructive）

### 移动端（侧边栏菜单）

在移动端汉堡菜单中，底部添加相同的功能：

```
Dashboard
Projects
Customers
Suppliers
Sales Orders
Purchase Orders
Settings
─────────────────
👤 User Settings
🗄️  System Settings
🚪 Logout
```

## 技术实现

### 组件更新

**文件**: `components/header.tsx`

#### 1. 导入必要的组件

```typescript
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { createClient } from "@/lib/supabase/client"
```

#### 2. 添加处理函数

```typescript
const supabase = createClient()

const handleLogout = async () => {
  await supabase.auth.signOut()
  router.push("/login")
}

const handleUserSettings = () => {
  router.push("/settings/user-settings")
}

const handleSystemSettings = () => {
  router.push("/settings")
}
```

#### 3. 桌面端下拉菜单

```tsx
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0">
      <Avatar className="h-10 w-10">
        <AvatarImage src="..." alt="User" />
        <AvatarFallback>U</AvatarFallback>
      </Avatar>
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent className="w-56" align="end">
    <DropdownMenuLabel>
      <div className="flex flex-col space-y-1">
        <p className="text-sm font-medium">User Account</p>
        <p className="text-xs text-muted-foreground">user@example.com</p>
      </div>
    </DropdownMenuLabel>
    <DropdownMenuSeparator />
    <DropdownMenuItem onClick={handleUserSettings}>
      <User className="mr-2 h-4 w-4" />
      <span>User Settings</span>
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleSystemSettings}>
      <Database className="mr-2 h-4 w-4" />
      <span>System Settings</span>
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem onClick={handleLogout} className="text-destructive">
      <LogOut className="mr-2 h-4 w-4" />
      <span>Logout</span>
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

#### 4. 移动端菜单

```tsx
<div className="pt-4 border-t space-y-2">
  <Button variant="ghost" onClick={() => {
    handleUserSettings()
    setMobileMenuOpen(false)
  }}>
    <User className="h-5 w-5" />
    <span>User Settings</span>
  </Button>
  <Button variant="ghost" onClick={() => {
    handleSystemSettings()
    setMobileMenuOpen(false)
  }}>
    <Database className="h-5 w-5" />
    <span>System Settings</span>
  </Button>
  <Button variant="ghost" onClick={handleLogout} className="text-destructive">
    <LogOut className="h-5 w-5" />
    <span>Logout</span>
  </Button>
</div>
```

## 用户体验改进

### 1. 清晰的分类

- **个人设置** (User Settings): 用户个人配置
- **系统设置** (System Settings): 全局配置管理

### 2. 一致的图标

- 👤 User - 用户设置
- 🗄️ Database - 系统设置
- 🚪 LogOut - 退出登录

### 3. 视觉反馈

- 下拉菜单对齐到右侧
- Logout 使用红色文字（destructive）
- 图标与文字对齐
- 移动端点击后自动关闭菜单

### 4. 响应式设计

- 桌面端：下拉菜单
- 移动端：侧边栏菜单
- 两端功能一致

## 路由结构

```
/settings                    - 系统配置（配置表管理）
  ├── ports                  - 港口配置
  ├── incoterms              - 贸易术语
  ├── shipping-methods       - 运输方式
  └── ...                    - 其他配置表

/settings/user-settings      - 用户个人设置
  ├── SMTP 配置
  ├── RFQ 邮件模板
  ├── 偏好设置
  └── 通知设置
```

## 未来优化

### 1. 动态用户信息

当前显示的是静态信息，可以改为动态获取：

```typescript
const [user, setUser] = useState<any>(null)

useEffect(() => {
  const getUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
  }
  getUser()
}, [])

// 在菜单中显示
<p className="text-xs text-muted-foreground">
  {user?.email || 'user@example.com'}
</p>
```

### 2. 用户头像

支持自定义头像：

```typescript
<AvatarImage 
  src={user?.user_metadata?.avatar_url || defaultAvatar} 
  alt={user?.email} 
/>
<AvatarFallback>
  {user?.email?.charAt(0).toUpperCase() || 'U'}
</AvatarFallback>
```

### 3. 角色权限

根据用户角色显示不同的菜单项：

```typescript
{user?.role === 'admin' && (
  <DropdownMenuItem onClick={handleAdminPanel}>
    <Shield className="mr-2 h-4 w-4" />
    <span>Admin Panel</span>
  </DropdownMenuItem>
)}
```

### 4. 通知徽章

在通知图标上显示未读数量：

```tsx
<button className="relative">
  <Bell className="h-5 w-5" />
  {unreadCount > 0 && (
    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-xs text-white flex items-center justify-center">
      {unreadCount}
    </span>
  )}
</button>
```

## 测试清单

- [ ] 桌面端点击头像显示下拉菜单
- [ ] 点击 "User Settings" 跳转到 `/settings/user-settings`
- [ ] 点击 "System Settings" 跳转到 `/settings`
- [ ] 点击 "Logout" 退出登录并跳转到登录页
- [ ] 移动端汉堡菜单显示相同功能
- [ ] 移动端点击菜单项后自动关闭侧边栏
- [ ] 下拉菜单在不同屏幕尺寸下正常显示
- [ ] 图标和文字对齐正确

## 相关文档

- [用户设置指南](./user-settings-guide.md)
- [配置管理系统](./configuration-management.md)
- [Header 组件](../components/header.tsx)
