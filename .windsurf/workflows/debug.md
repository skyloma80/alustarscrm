---
description: 调试 Next.js 应用
auto_execution_mode: 3
---

# Next.js 应用调试工作流

## 🚀 快速开始 - 自动化调试命令

### 一键全自动调试
```
请帮我全面调试应用，包括：启动服务器、打开浏览器预览、显示日志
```

### 常用快捷命令

**启动和预览**
```
请启动开发服务器
请打开浏览器预览 http://localhost:3000
请访问产品页面 /products
```

**查看日志**
```
请显示服务器终端日志
请显示浏览器控制台错误
请显示最近 50 行日志
```

**问题排查**
```
页面无法加载，请帮我检查
API 返回 500 错误，请排查原因
数据库连接失败，请检查配置
```

**代码检查**
```
请运行 TypeScript 类型检查
请检查编译错误
请查看最近的代码更改
```

---

## 1. 检查开发服务器状态

```powershell
# 检查端口占用情况
netstat -ano | findstr :3000
```

如果端口被占用，终止进程或使用其他端口：
```powershell
# 终止占用端口的进程
taskkill /PID <进程ID> /F

# 或者使用其他端口启动
yarn dev -- -p 3001
```

## 2. 清理缓存和重新安装依赖

// turbo
```powershell
# 删除 node_modules 和 .next 缓存
Remove-Item -Recurse -Force node_modules, .next
```

// turbo
```powershell
# 重新安装依赖
yarn install
```

## 3. 检查环境变量配置

```powershell
# 查看 .env.local 文件是否存在
Get-Item .env.local
```

必需的环境变量：
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `AI_API_KEY` (如果使用 AI 功能)

## 4. 启动开发服务器（详细日志模式）

// turbo
```powershell
# 启动开发服务器
yarn dev
```

观察控制台输出，注意以下信息：
- 编译错误
- TypeScript 类型错误
- API 路由错误
- 数据库连接问题

## 5. 自动打开浏览器预览并获取日志

### 🚀 一键自动化调试（推荐）

**直接告诉 AI 助手：**
```
请执行以下调试步骤：
1. 启动开发服务器（如果未运行）
2. 打开浏览器预览 http://localhost:3000
3. 显示控制台日志
4. 显示服务器终端输出
```

**或者使用简化命令：**
```
请帮我调试首页
请帮我调试产品列表页面 /products
请打开 /rfqs 页面并检查错误
```

### 🔍 AI 助手自动执行的操作

**1. 浏览器预览自动化**
- ✅ 自动启动浏览器预览窗口
- ✅ 实时获取控制台日志（错误、警告、信息）
- ✅ 自动捕获页面截图
- ✅ 监控网络请求和响应
- ✅ 捕获 JavaScript 异常

**2. 服务器日志监控**
- ✅ 自动读取终端输出
- ✅ 显示 API 路由日志
- ✅ 捕获编译错误信息
- ✅ 显示数据库查询日志

**3. 智能分析**
- ✅ 识别错误类型和原因
- ✅ 定位问题代码位置
- ✅ 提供具体修复建议
- ✅ 必要时自动修复代码

### 📋 分步骤自动化调试

**步骤 1：启动浏览器预览**
```
请打开浏览器预览 http://localhost:3000
```

AI 会自动：
1. 检查开发服务器是否运行
2. 启动浏览器预览工具
3. 加载指定页面
4. 开始监听控制台事件

**步骤 2：检查特定页面**
```
请访问产品列表页面并检查错误
请打开登录页面 http://localhost:3000/login
请测试 RFQ 创建功能 /rfqs/new
```

**步骤 3：查看服务器日志**
```
请显示服务器终端的最新日志
请查看最近的 API 错误
请显示编译信息
```

**步骤 4：获取详细错误信息**
```
请显示浏览器控制台的所有错误
请检查网络请求是否有失败
请显示最近 20 条日志
```

### 🎯 常见调试场景

**场景 1：页面白屏/无法加载**
```
页面无法加载，请帮我检查：
1. 浏览器控制台错误
2. 服务器编译错误
3. 网络请求状态
```

**场景 2：API 请求失败**
```
API 请求失败，请帮我：
1. 打开 Network 面板
2. 显示失败的请求详情
3. 检查服务器端日志
```

**场景 3：数据库查询问题**
```
数据库查询有问题，请：
1. 显示服务器 SQL 日志
2. 检查 Supabase 连接
3. 查看控制台错误
```

**场景 4：样式显示异常**
```
样式不正常，请帮我：
1. 打开页面预览
2. 截图当前状态
3. 检查控制台 CSS 警告
```

### 手动调试（备选方案）

如果需要手动检查，可以按 `F12` 打开浏览器开发者工具：

**Console 标签（控制台日志）**
- 查看 JavaScript 错误（红色）和警告（黄色）
- 查看 `console.log()` 输出的调试信息
- 使用 `Ctrl + F` 搜索特定日志

**Network 标签（网络请求）**
- 查看所有 HTTP 请求
- 检查 API 返回状态码（200、404、500等）
- 查看请求/响应数据
- 筛选 XHR（API 请求）

**常用调试日志格式**
```typescript
console.log('🔍 调试点:', { 变量名, 数据 });
console.error('❌ 错误:', error);
console.warn('⚠️ 警告:', '注意事项');
console.table(数组数据); // 表格形式显示
```

## 6. 查看服务器终端日志

### 🖥️ 自动读取终端输出

**让 AI 助手自动读取服务器日志：**
```
请显示开发服务器的终端日志
请查看最近的服务器输出
请显示最近 50 行日志
```

AI 会自动：
- ✅ 读取正在运行的 `yarn dev` 进程输出
- ✅ 显示编译信息、错误、警告
- ✅ 捕获 API 路由的 console.log 输出
- ✅ 显示数据库查询日志

### 📊 日志类型和含义

**编译成功日志**
```
✓ Compiled successfully in 1.2s
✓ Ready on http://localhost:3000
```
说明：应用已成功编译，可以访问

**编译错误日志**
```
✗ Failed to compile
./app/products/page.tsx
Module not found: Can't resolve '@/components/ProductList'
```
说明：代码有语法错误或导入路径错误

**API 路由日志**
```
POST /api/products 200 in 234ms
GET /api/customers 500 in 12ms
```
说明：显示 API 请求的方法、路径、状态码、耗时

**自定义日志输出**
```
🔍 调试信息: { userId: '123', action: 'create' }
✅ 产品创建成功: PRD-2025-00001
❌ 错误: Database connection failed
```
说明：你在代码中添加的 console.log 输出

### 🔍 常见日志模式

**查找特定错误**
```
请在服务器日志中搜索 "error" 关键字
请显示包含 "500" 的日志行
请查找数据库相关的错误信息
```

**监控性能**
```
请显示响应时间超过 1000ms 的 API 请求
请查看最慢的 5 个请求
```

**追踪特定请求**
```
请显示 /api/products 的所有请求日志
请查找用户 ID 为 123 的操作记录
```

### 📝 在代码中添加有效日志

**API 路由日志示例**
```typescript
// app/api/products/route.ts
export async function POST(request: Request) {
  console.log('📥 收到产品创建请求');
  
  const body = await request.json();
  console.log('📊 请求数据:', body);
  
  try {
    const result = await createProduct(body);
    console.log('✅ 产品创建成功:', result.id);
    return NextResponse.json(result);
  } catch (error) {
    console.error('❌ 产品创建失败:', error);
    return NextResponse.json(
      { error: '创建失败' }, 
      { status: 500 }
    );
  }
}
```

**服务端组件日志示例**
```typescript
// app/products/page.tsx
export default async function ProductsPage() {
  console.log('🔄 开始加载产品列表');
  
  const products = await getProducts();
  console.log(`📦 获取到 ${products.length} 个产品`);
  
  return <ProductList products={products} />;
}
```

### ⚠️ 日志最佳实践

**使用有意义的图标**
- 🔍 调试信息
- ✅ 成功操作
- ❌ 错误信息
- ⚠️ 警告信息
- 📥 接收请求
- 📤 发送响应
- 🔄 处理中
- 💾 数据库操作

**包含上下文信息**
```typescript
// ❌ 不好的日志
console.log('Error');

// ✅ 好的日志
console.error('❌ 产品创建失败', {
  productId: product.id,
  error: error.message,
  timestamp: new Date().toISOString()
});
```

**使用适当的日志级别**
```typescript
console.log()   // 一般信息
console.info()  // 重要信息
console.warn()  // 警告信息
console.error() // 错误信息
console.debug() // 调试信息（生产环境可能被过滤）
```

## 7. 常见问题排查

### API 路由 500 错误
1. 检查 API 路由文件的错误处理
2. 查看服务器控制台的详细错误信息
3. 验证数据库连接配置

**AI 助手命令：**
```
API 返回 500 错误，请帮我：
1. 显示服务器最近的错误日志
2. 检查数据库连接
3. 查看 API 路由代码
```

### 页面白屏
1. 检查浏览器控制台的错误信息
2. 验证组件导入路径
3. 检查 async/await 使用是否正确

**AI 助手命令：**
```
页面白屏了，请：
1. 打开浏览器预览并截图
2. 显示控制台错误
3. 检查编译日志
```

### 数据库连接失败
1. 确认 Supabase 凭据正确
2. 检查网络连接
3. 验证 RLS (Row Level Security) 策略

**AI 助手命令：**
```
数据库连接失败，请检查：
1. .env.local 配置
2. Supabase 连接日志
3. 网络请求状态
```

### TypeScript 类型错误
```powershell
# 运行类型检查
yarn tsc --noEmit
```

**AI 助手命令：**
```
有 TypeScript 错误，请：
1. 运行类型检查命令
2. 显示错误详情
3. 建议修复方案
```

## 8. 重启服务器

如果修改了配置文件或遇到奇怪的缓存问题，重启服务器：

// turbo
```powershell
# 停止开发服务器（Ctrl+C），然后重启
yarn dev
```

**AI 助手命令：**
```
请帮我重启开发服务器
```

## 9. 构建测试

测试生产环境构建，发现只在生产模式下出现的问题：

```powershell
# 执行生产构建测试
yarn build
```

**AI 助手命令：**
```
请运行生产构建测试
请检查构建过程是否有错误
```

构建成功后，可以本地运行生产版本：
```powershell
yarn start
```

## 10. 数据库调试

如果是数据库相关问题：

1. 检查 Supabase 表结构
2. 查看 SQL 查询日志
3. 测试 API 端点：
   ```powershell
   # 使用 curl 或 Postman 测试
   curl http://localhost:3000/api/test-endpoint
   ```

## 常用调试技巧

- **使用 debugger 语句**：在代码中插入 `debugger;` 断点
- **React DevTools**：安装浏览器扩展查看组件状态
- **Network 监控**：观察 API 请求和响应
- **Console 搜索**：使用控制台的过滤功能定位问题

## 紧急修复清单

如果应用完全无法启动：

1. ✅ 检查 Node.js 版本（需要 18+）
2. ✅ 确认 `package.json` 中的依赖完整
3. ✅ 删除 `.next` 和 `node_modules` 重新安装
4. ✅ 检查 `.env.local` 文件存在且配置正确
5. ✅ 验证没有语法错误（特别是最近修改的文件）
6. ✅ 查看 Git 差异，确认最近的改动

---

## 11. 📚 完整调试示例

### 示例 1：新页面开发调试

**场景**：开发新的产品列表页面

```
1. 请启动开发服务器
2. 请打开浏览器预览 http://localhost:3000/products
3. 请显示控制台日志和服务器日志
```

AI 会自动：
- ✅ 检查服务器是否运行
- ✅ 启动浏览器预览
- ✅ 显示页面截图
- ✅ 报告任何错误
- ✅ 显示服务器编译信息

### 示例 2：API 调试

**场景**：产品创建 API 返回错误

```
产品创建失败，请帮我：
1. 显示最近的 API 请求日志
2. 检查 /api/products POST 请求
3. 显示数据库连接状态
4. 查看错误堆栈
```

AI 会自动：
- ✅ 读取服务器终端日志
- ✅ 查找相关 API 请求记录
- ✅ 分析错误原因
- ✅ 提供修复建议

### 示例 3：性能问题排查

**场景**：页面加载很慢

```
产品列表页面很慢，请：
1. 打开浏览器预览并计时
2. 显示网络请求瀑布图
3. 查看 API 响应时间
4. 检查数据库查询日志
```

AI 会自动：
- ✅ 测量页面加载时间
- ✅ 分析网络请求
- ✅ 识别慢查询
- ✅ 建议优化方案

### 示例 4：样式问题调试

**场景**：按钮样式不正确

```
按钮样式有问题，请：
1. 打开产品详情页面
2. 截图当前状态
3. 检查控制台 CSS 警告
4. 查看 Tailwind 编译日志
```

AI 会自动：
- ✅ 截取页面当前状态
- ✅ 检查样式相关错误
- ✅ 验证 CSS 类名
- ✅ 提供修复建议

## 12. 💡 调试技巧总结

### 主动式调试
不等问题出现，而是：
- ✅ 开发时始终打开浏览器预览
- ✅ 保持终端日志可见
- ✅ 定期检查控制台错误
- ✅ 使用有意义的日志输出

### 使用 AI 助手的优势
- 🤖 自动化重复性任务
- 🔍 快速定位问题根源
- 💡 提供专业修复建议
- ⚡ 实时监控和反馈
- 📊 综合分析多个信息源

### 最佳实践
1. **先看日志**：80% 的问题可以通过日志发现
2. **小步快跑**：频繁测试，及早发现问题
3. **善用 AI**：让 AI 帮你自动化调试流程
4. **记录经验**：建立常见问题解决方案库
5. **保持清洁**：定期清理缓存和依赖

## 13. 🔗 相关资源

### 工具和扩展
- **React DevTools**：查看组件状态和 props
- **Redux DevTools**：状态管理调试（如果使用）
- **Supabase Dashboard**：数据库查询和日志
- **Postman/Thunder Client**：API 测试

### 常用命令速查
```powershell
# 开发
yarn dev              # 启动开发服务器
yarn build           # 生产构建
yarn start           # 运行生产版本

# 检查
yarn tsc --noEmit    # TypeScript 类型检查
yarn lint            # ESLint 代码检查

# 清理
Remove-Item -Recurse -Force .next    # 清理构建缓存
Remove-Item -Recurse -Force node_modules  # 清理依赖
```

### 快捷键
- `F12` - 打开浏览器开发者工具
- `Ctrl + Shift + C` - 元素选择器
- `Ctrl + Shift + J` - 直接打开控制台
- `Ctrl + R` - 刷新页面
- `Ctrl + Shift + R` - 强制刷新（清缓存）

---

## 🎯 记住这些自动化命令

**遇到问题时，直接告诉 AI：**

```
❌ 页面报错了 → "请打开浏览器预览并显示错误"
❌ API 不工作 → "请显示服务器日志并检查 API 路由"
❌ 样式不对 → "请打开页面并截图，检查控制台"
❌ 很慢 → "请分析页面性能和网络请求"
❌ 编译失败 → "请显示编译错误并建议修复"
```

**AI 会自动帮你：**
1. 🔍 读取所有相关日志
2. 📊 分析错误原因
3. 💡 提供修复方案
4. ✅ 必要时自动修复代码

---

**提示**：大多数问题可以通过清理缓存和重启开发服务器解决。记得保持控制台输出可见，第一时间发现错误信息。使用 AI 助手可以大大提高调试效率！
