# 🔧 修复 Cloudflare Pages 部署失败

## 问题
```
Missing: puppeteer@24.32.1 from lock file
```

`package-lock.json` 与 `package.json` 不同步。

---

## ✅ 解决方案（执行顺序）

### 步骤 1：关闭所有进程

1. **关闭所有终端窗口**
2. **关闭 VS Code** 或其他 IDE
3. **关闭本地开发服务器**（`npm run dev`）
4. 重新打开终端

### 步骤 2：删除旧文件

```powershell
# 删除 node_modules
rm -r -force node_modules

# 删除 package-lock.json
rm package-lock.json
```

### 步骤 3：重新安装依赖

```powershell
# 重新安装（会自动生成新的 package-lock.json）
npm install
```

### 步骤 4：提交更改

```powershell
# 添加更改
git add .

# 提交（已删除 puppeteer）
git commit -m "fix: 删除 puppeteer 依赖，适配 Cloudflare Pages"

# 推送
git push origin production
```

---

## 📋 修改内容

### 已修改的文件：
- ✅ `package.json` - 删除了 `puppeteer` 依赖
- ✅ `package-lock.json` - 将重新生成（同步版本）

### 为什么删除 Puppeteer？
- ❌ Cloudflare Pages 不支持 Node.js 运行时
- ❌ Puppeteer 需要 Chromium，无法在边缘环境运行
- ✅ 已改用浏览器原生打印功能

---

## 🚀 重新部署

完成上述步骤后：

1. **推送成功后**，Cloudflare 会自动触发新的构建
2. 或者手动触发：Cloudflare Dashboard → 你的项目 → **Retry deployment**
3. 等待 3-5 分钟

---

## ⚠️ 如果仍然失败

### 选项 1：清除 Cloudflare 缓存

在 Cloudflare Dashboard：
1. 进入你的项目
2. Settings → Build & deployments
3. 点击 **Clear build cache**
4. 重新触发部署

### 选项 2：删除并重新创建项目

1. 删除现有项目
2. 重新连接 GitHub
3. 选择 `production` 分支
4. 配置环境变量（3个）

---

## 📝 验证

构建成功的标志：
```
✅ Installing project dependencies: npm clean-install
✅ Success: Installed dependencies
✅ Building application...
✅ Success: Finished building
```

访问：`https://alustarscrm.pages.dev`

---

## 💡 快速检查清单

- [ ] 关闭所有进程
- [ ] 删除 `node_modules` 和 `package-lock.json`
- [ ] 运行 `npm install`
- [ ] 确认 `package.json` 中无 puppeteer
- [ ] 提交并推送到 `production` 分支
- [ ] Cloudflare 自动触发构建
- [ ] 等待部署完成

---

## 🔗 相关文档

- `.cloudflare/CLOUDFLARE_READY.md` - 完整部署指南
- `.cloudflare/env-variables.txt` - 环境变量清单
- `docs/PRINT_PDF_OPTIMIZATION.md` - PDF 打印优化说明
