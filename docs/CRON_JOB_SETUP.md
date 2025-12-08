# Vercel Cron Jobs 设置（可选）

## 如果需要更可靠的每日汇率更新

### 步骤 1: 创建 Cron API 路由

创建文件 `app/api/cron/update-exchange-rates/route.ts`:

```typescript
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  // 验证 Cron Secret（安全性）
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // 强制刷新汇率缓存
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/exchange-rates?force=true`)
    const data = await response.json()
    
    console.log('✅ Cron Job: 汇率已更新', data)
    
    return NextResponse.json({
      success: true,
      message: 'Exchange rates updated',
      data
    })
  } catch (error: any) {
    console.error('❌ Cron Job: 汇率更新失败', error)
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 })
  }
}
```

### 步骤 2: 配置 Vercel Cron

创建 `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/update-exchange-rates",
      "schedule": "0 0 * * *"
    }
  ]
}
```

**时间说明**：
- `0 0 * * *` = 每天 00:00 UTC 执行
- `0 8 * * *` = 每天 08:00 UTC 执行（北京时间 16:00）

### 步骤 3: 设置环境变量

在 Vercel 或 `.env` 中添加：

```bash
CRON_SECRET=your_random_secret_key_here
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

### 步骤 4: 部署

```bash
git add .
git commit -m "Add cron job for exchange rates"
git push
```

## 优势

1. **可靠性高**：无论用户是否在线都会执行
2. **服务器端**：不依赖前端页面
3. **定时精确**：Vercel 保证执行
4. **自动化**：无需人工干预

## 监控

查看 Vercel Dashboard → Settings → Cron Jobs
- 查看执行历史
- 查看执行日志
- 手动触发测试

## 成本

- Vercel Hobby 计划：**免费**
- 每天执行一次：完全在免费额度内
