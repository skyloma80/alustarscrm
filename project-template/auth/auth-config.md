# 认证系统配置指南

## 概述

本指南说明如何在项目中配置和使用基于 Supabase 的认证系统。

---

## 1. Supabase配置

### 1.1 创建Supabase项目

1. 访问 [Supabase](https://supabase.com)
2. 点击 "New Project"
3. 填写项目信息：
   - Name: 项目名称
   - Database Password: 数据库密码（请妥善保管）
   - Region: 选择离用户最近的区域

### 1.2 获取API密钥

在项目Dashboard中：
1. 进入 Settings → API
2. 复制以下信息：
   - **Project URL**: `https://xxx.supabase.co`
   - **anon public key**: 公开密钥
   - **service_role key**: 服务端密钥（保密）

### 1.3 配置环境变量

在项目根目录创建 `.env.local` 文件：

```env
# Supabase配置
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# 应用配置
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

---

## 2. Supabase客户端配置

### 2.1 安装依赖

```bash
npm install @supabase/supabase-js @supabase/ssr
```

### 2.2 创建客户端配置

**浏览器客户端** (`lib/supabase/client.ts`):

```typescript
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/lib/types/database'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

**服务端客户端** (`lib/supabase/server.ts`):

```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/lib/types/database'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: any) {
          try {
            cookieStore.set({ name, value, ...options })
          } catch (error) {
            // 在Server Component中可能会失败，这是正常的
          }
        },
        remove(name: string, options: any) {
          try {
            cookieStore.set({ name, value: '', ...options })
          } catch (error) {
            // 同上
          }
        },
      },
    }
  )
}
```

---

## 3. 认证配置

### 3.1 配置认证提供商

在Supabase Dashboard：
1. Authentication → Providers
2. 启用需要的认证方式：
   - ✅ Email (推荐)
   - ✅ Google (可选)
   - ✅ GitHub (可选)

### 3.2 配置邮件模板

在 Authentication → Email Templates：

**确认邮件模板：**
```html
<h2>确认您的邮箱</h2>
<p>感谢注册！请点击下面的链接确认您的邮箱地址：</p>
<p><a href="{{ .ConfirmationURL }}">确认邮箱</a></p>
```

**重置密码模板：**
```html
<h2>重置密码</h2>
<p>您请求重置密码。请点击下面的链接：</p>
<p><a href="{{ .ConfirmationURL }}">重置密码</a></p>
<p>如果这不是您的操作，请忽略此邮件。</p>
```

### 3.3 配置重定向URL

在 Authentication → URL Configuration：
```
Site URL: http://localhost:3000
Redirect URLs:
  - http://localhost:3000/auth/callback
  - https://your-production-domain.com/auth/callback
```

---

## 4. 中间件保护

创建 `middleware.ts` 保护需要认证的路由：

```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: any) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: any) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // 定义公开路由
  const publicRoutes = ['/login', '/register', '/reset-password']
  const isPublicRoute = publicRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  )

  // 未登录且访问受保护路由 → 重定向到登录
  if (!user && !isPublicRoute) {
    const redirectUrl = new URL('/login', request.url)
    redirectUrl.searchParams.set('redirect', request.nextUrl.pathname)
    return NextResponse.redirect(redirectUrl)
  }

  // 已登录且访问登录页 → 重定向到首页
  if (user && isPublicRoute) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

---

## 5. 数据库配置

### 5.1 创建用户表

```sql
-- 用户配置表（扩展auth.users）
CREATE TABLE public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 启用RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- 用户只能查看和修改自己的资料
CREATE POLICY "Users can view own profile"
ON public.user_profiles
FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
ON public.user_profiles
FOR UPDATE
USING (auth.uid() = id);

-- 自动创建用户配置
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### 5.2 角色和权限表

```sql
-- 角色表
CREATE TABLE public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 用户角色关联表
CREATE TABLE public.user_roles (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id UUID REFERENCES public.roles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

-- 启用RLS
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 所有人可以查看角色
CREATE POLICY "Anyone can view roles"
ON public.roles
FOR SELECT
TO authenticated
USING (true);

-- 用户可以查看自己的角色
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

-- 插入默认角色
INSERT INTO public.roles (name, description) VALUES
  ('admin', '系统管理员'),
  ('user', '普通用户');
```

---

## 6. 使用示例

### 6.1 注册用户

```typescript
import { createClient } from '@/lib/supabase/client'

async function signUp(email: string, password: string, fullName: string) {
  const supabase = createClient()
  
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  })
  
  if (error) throw error
  return data
}
```

### 6.2 登录

```typescript
async function signIn(email: string, password: string) {
  const supabase = createClient()
  
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  
  if (error) throw error
  return data
}
```

### 6.3 退出登录

```typescript
async function signOut() {
  const supabase = createClient()
  await supabase.auth.signOut()
}
```

### 6.4 获取当前用户

```typescript
// 客户端
const supabase = createClient()
const { data: { user } } = await supabase.auth.getUser()

// 服务端
const supabase = await createClient()
const { data: { user } } = await supabase.auth.getUser()
```

### 6.5 重置密码

```typescript
// 发送重置邮件
async function sendResetEmail(email: string) {
  const supabase = createClient()
  
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  
  if (error) throw error
}

// 更新密码
async function updatePassword(newPassword: string) {
  const supabase = createClient()
  
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  })
  
  if (error) throw error
}
```

---

## 7. 自定义Hook

创建 `hooks/use-auth.ts`：

```typescript
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    // 获取当前用户
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      setLoading(false)
    })

    // 监听认证状态变化
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  return {
    user,
    loading,
    signOut: () => supabase.auth.signOut(),
  }
}
```

使用：

```typescript
function MyComponent() {
  const { user, loading, signOut } = useAuth()
  
  if (loading) return <div>Loading...</div>
  if (!user) return <div>Please login</div>
  
  return (
    <div>
      <p>Welcome {user.email}</p>
      <button onClick={signOut}>Sign out</button>
    </div>
  )
}
```

---

## 8. 安全最佳实践

### 8.1 Row Level Security (RLS)

始终为数据表启用RLS：

```sql
ALTER TABLE your_table ENABLE ROW LEVEL SECURITY;

-- 用户只能访问自己的数据
CREATE POLICY "Users can only access own data"
ON your_table
FOR ALL
USING (auth.uid() = user_id);
```

### 8.2 API密钥安全

- ✅ `anon key` 可以在前端使用
- ❌ `service_role key` 只能在服务端使用，不能暴露到前端
- ✅ 使用环境变量存储密钥
- ✅ 不要将 `.env.local` 提交到Git

### 8.3 密码策略

在Supabase Dashboard → Authentication → Settings：
- 最小密码长度：8位
- 要求包含：大小写字母、数字
- 启用密码历史

---

## 9. 常见问题

### Q1: 用户注册后收不到验证邮件？
**A**: 检查Supabase邮件配置：
1. Authentication → Email Templates
2. 确认SMTP配置正确
3. 检查垃圾邮件文件夹

### Q2: 中间件一直重定向？
**A**: 检查：
1. Cookie设置是否正确
2. 公开路由配置是否完整
3. Supabase客户端是否正确初始化

### Q3: RLS策略导致无法查询数据？
**A**: 检查：
1. 是否启用了RLS
2. 策略是否正确
3. 使用service_role key可以绕过RLS（仅服务端）

---

## 10. 相关资源

- [Supabase Auth文档](https://supabase.com/docs/guides/auth)
- [Next.js Auth示例](https://github.com/vercel/next.js/tree/canary/examples/with-supabase)
- [Supabase RLS文档](https://supabase.com/docs/guides/auth/row-level-security)

---

## 下一步

1. ✅ 配置Supabase项目
2. ✅ 创建环境变量文件
3. ✅ 配置Supabase客户端
4. ✅ 创建用户表和RLS策略
5. ✅ 实现登录/注册页面
6. ✅ 配置中间件保护路由
7. ✅ 测试认证流程
