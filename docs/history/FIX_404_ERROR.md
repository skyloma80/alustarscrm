# 修复 404 错误：生成形式发票 API

## 🐛 错误信息
```
POST /api/orders/56725ce4-9803-4e21-a09e-4c437c6059db/generate-pi 404
```

## ✅ 问题原因
API 路由文件已创建，但 Next.js 开发服务器可能需要完全重启才能识别新的动态路由。

## 🔧 解决方案

### 方法 1: 完全重启开发服务器（推荐）

#### Windows PowerShell:
```powershell
# 1. 停止所有 Node 进程
taskkill /F /IM node.exe

# 2. 等待 2 秒
Start-Sleep -Seconds 2

# 3. 重新启动
npm run dev
```

#### 或者手动操作:
1. 按 `Ctrl + C` 停止当前的 `npm run dev`
2. 等待完全停止（看到命令提示符）
3. 重新运行 `npm run dev`

### 方法 2: 清理缓存并重启

```powershell
# 删除 .next 目录
Remove-Item -Recurse -Force .next

# 重新启动
npm run dev
```

### 方法 3: 使用不同端口

```powershell
# 如果端口被占用，明确指定端口
npm run dev -- -p 3003
```

---

## 🔍 验证修复

### 1. 检查服务器日志
启动后应该看到：
```
✓ Ready in 3-5s
✓ Compiled /middleware
```

### 2. 测试 API 路由
打开浏览器控制台（F12），在订单详情页点击"生成形式发票"，查看网络请求：

**正确响应**:
```
Status: 200 OK
Response: { success: true, invoice: {...} }
```

### 3. 检查路由文件
确认文件存在：
```
d:\AlustarsCRM\app\api\orders\[id]\generate-pi\route.ts ✅
```

---

## 📊 API 路由结构

```
app/api/orders/
├── [id]/
│   ├── generate-pi/
│   │   └── route.ts          ← 生成形式发票 ✅
│   ├── invoices/
│   │   ├── route.ts          ← 发票列表/创建 ✅
│   │   └── [invoiceId]/
│   │       └── route.ts      ← 更新/删除发票 ✅
│   ├── payments/             ← 收付款 ✅
│   ├── shipments/            ← 发货批次 ✅
│   ├── link-po/              ← 关联采购 ✅
│   └── ...
```

---

## 🧪 测试步骤

1. **重启服务器**
2. **访问订单详情页**: `http://localhost:3000/orders/[订单ID]`
3. **切换到财务管理 Tab**
4. **点击"发票管理"按钮**
5. **点击"生成形式发票"**
6. **预期结果**: 
   - ✅ 成功创建发票
   - ✅ 发票号格式: `PI-2025-00001`
   - ✅ Toast 提示成功
   - ✅ 发票列表刷新

---

## 🚨 如果仍然 404

### 检查清单:
- [ ] 文件路径正确: `app/api/orders/[id]/generate-pi/route.ts`
- [ ] 文件名是 `route.ts`（不是 `route.tsx`）
- [ ] 导出了 `POST` 函数
- [ ] .next 目录已清理
- [ ] 没有 TypeScript 编译错误
- [ ] 服务器完全重启

### 调试方法:
```powershell
# 查看所有 API 路由
Get-ChildItem -Path "app\api" -Recurse -Filter "route.ts" | Select-Object FullName

# 检查端口占用
netstat -ano | findstr :3000
```

---

## ✅ 修复后应该看到

**浏览器网络请求**:
```
Request URL: http://localhost:3000/api/orders/[id]/generate-pi
Method: POST
Status: 200 OK
Response Time: < 1000ms
```

**Toast 提示**:
```
✅ 形式发票生成成功
发票号: PI-2025-00001
```

---

## 📝 常见错误

### 错误 1: 端口占用
```
Error: Port 3000 is already in use
```
**解决**: 杀掉进程或使用其他端口

### 错误 2: 编译错误
```
Error: Module not found
```
**解决**: 检查导入路径，重新安装依赖

### 错误 3: 权限错误
```
Error: EACCES: permission denied
```
**解决**: 以管理员身份运行终端

---

## 🎯 预期完整流程

1. 用户点击"生成形式发票" ✅
2. 前端发送 POST 请求 ✅
3. API 验证订单存在 ✅
4. API 生成发票号 ✅
5. API 创建发票记录 ✅
6. 返回成功响应 ✅
7. 前端刷新发票列表 ✅
8. 显示成功提示 ✅

**现在重启服务器，应该就能正常工作了！** 🚀
