# 自动化测试文档

## 📋 概述

本项目使用 **Puppeteer** 进行端到端（E2E）自动化测试，可以自动测试智能报价系统的核心功能。

---

## 🚀 快速开始

### 1. 确保开发环境运行

```bash
# 启动Supabase（如果还没启动）
supabase start

# 启动开发服务器
npm run dev
```

### 2. 导入测试数据（重要！）

```bash
# 导入产品和RFQ测试数据
npm run seed:test
```

这会导入：
- ✅ 6个测试产品（PCB板、棉布、LED灯等）
- ✅ 1个完整的RFQ测试数据
- ✅ 3家供应商的报价（用于AI分析和混合采购测试）

### 3. 运行自动化测试

```bash
# 可视化模式（推荐首次使用）- 可以看到浏览器操作
npm run test:e2e

# 无头模式（后台运行）
npm run test:e2e:headless
```

---

## 📦 测试内容

### 测试场景覆盖

✅ **测试1: 用户登录**
- 访问登录页面
- 输入测试用户凭证
- 验证登录成功

✅ **测试2: AI智能分析**
- 导航到RFQ比价页面
- 点击"AI智能分析"按钮
- 验证AI分析结果显示

✅ **测试3: 一键应用AI推荐**
- 点击"一键应用AI推荐方案"按钮
- 验证混合采购选择保存成功
- 检查成功提示消息

✅ **测试4: 报价草稿自动保存**
- 创建新报价
- 填写备注和数据
- 验证自动保存触发（2秒）
- 刷新页面验证数据恢复

---

## 📁 项目结构

```
tests/
├── e2e/
│   ├── quotation-system.test.js  # 主测试脚本
│   └── config.js                  # 测试配置
├── screenshots/                   # 测试截图（自动生成）
│   ├── final-result.png          # 最终结果截图
│   └── error-screenshot.png      # 错误截图
└── README.md                      # 本文档
```

---

## ⚙️ 配置选项

### 环境变量

在运行测试前，可以设置以下环境变量：

```bash
# Windows CMD
set HEADLESS=true
set TEST_TIMEOUT=60000
set SLOW_MO=200

# PowerShell
$env:HEADLESS="true"
$env:TEST_TIMEOUT="60000"
$env:SLOW_MO="200"

# 然后运行测试
npm run test:e2e
```

### 配置文件 (`tests/e2e/config.js`)

```javascript
{
  app: {
    baseUrl: 'http://localhost:3000',  // 应用地址
  },
  browser: {
    headless: false,   // 是否无头模式
    slowMo: 100,       // 操作延迟(ms)
    timeout: 30000,    // 超时时间(ms)
  },
  testUsers: {
    admin: {
      email: 'admin@wedomarex.com',
      password: 'admin123456'
    }
  }
}
```

---

## 🔍 调试技巧

### 1. 查看浏览器操作

```bash
# 使用可视化模式
npm run test:e2e
```

在测试运行时，你会看到 Chrome 浏览器自动执行操作。

### 2. 调整操作速度

编辑 `tests/e2e/config.js`:
```javascript
slowMo: 500  // 每个操作延迟500ms，便于观察
```

### 3. 增加超时时间

如果网络较慢或页面加载慢：
```javascript
timeout: 60000  // 增加到60秒
```

### 4. 查看截图

测试完成后，查看 `tests/screenshots/` 目录：
- `final-result.png` - 测试结束时的页面
- `error-screenshot.png` - 发生错误时的页面

### 5. 查看控制台日志

测试脚本会输出详细的执行日志：
```
🚀 开始自动化测试...

📝 测试1: 用户登录
✅ 登录成功

📝 测试2: RFQ比价 - AI智能分析
   找到 3 个RFQ记录
   点击AI智能分析按钮...
   等待AI分析结果...
✅ AI分析成功显示

...
```

---

## 🐛 常见问题

### Q: 测试失败："未找到RFQ记录"

**A**: 数据库中没有RFQ测试数据。

**解决方法**:
1. 通过UI创建测试RFQ
2. 或者运行种子数据：
   ```bash
   npm run seeds:import
   ```

### Q: 测试失败："登录失败"

**A**: 测试用户不存在或密码错误。

**解决方法**:
1. 检查 `tests/e2e/config.js` 中的用户凭证
2. 或者创建管理员用户：
   ```bash
   npm run user:setup-admin
   ```

### Q: 浏览器无法启动

**A**: Puppeteer Chrome 下载问题。

**解决方法**:
```bash
# 重新安装 Puppeteer
npm install puppeteer --force
```

### Q: 测试运行太快看不清

**A**: 增加延迟时间。

**解决方法**:
编辑 `tests/e2e/config.js`:
```javascript
slowMo: 1000  // 每步延迟1秒
```

---

## 📊 测试报告

测试完成后会显示摘要：

```
==================================================
📊 测试结果总结
==================================================
✅ 通过: 5 个测试
❌ 失败: 0 个测试
📈 成功率: 100.0%
==================================================

📸 已保存最终截图: tests/screenshots/final-result.png
```

---

## 🔧 高级用法

### 自定义测试场景

编辑 `tests/e2e/quotation-system.test.js` 添加新的测试：

```javascript
// 测试5: 自定义场景
console.log('📝 测试5: 我的自定义测试');

await page.goto(`${config.baseUrl}/my-page`);
// ... 添加测试步骤
```

### 使用特定测试数据

在 `tests/e2e/config.js` 中配置：

```javascript
testData: {
  projectId: 'YOUR_PROJECT_ID',
  rfqId: 'YOUR_RFQ_ID',
}
```

然后在测试中使用：

```javascript
const { testData } = require('./config');
await page.goto(`${config.baseUrl}/rfqs/${testData.rfqId}/comparison`);
```

### 生成测试报告

可以集成测试报告工具（如 Mochawesome）：

```bash
npm install --save-dev mochawesome
```

---

## 🎯 最佳实践

1. **测试前准备数据**
   - 确保数据库有测试数据
   - 使用种子数据或创建测试数据

2. **首次运行使用可视化模式**
   - 观察测试流程
   - 发现问题更容易

3. **CI/CD 使用无头模式**
   - 运行更快
   - 节省资源

4. **定期查看截图**
   - 验证UI正确性
   - 发现样式问题

5. **保持测试独立**
   - 每个测试不依赖其他测试
   - 可以单独运行任何测试

---

## 📞 技术支持

遇到问题？

1. 查看控制台输出
2. 查看错误截图
3. 检查浏览器控制台（F12）
4. 参考 Puppeteer 文档: https://pptr.dev/

---

## 🎉 开始测试

准备好了吗？运行第一个测试：

```bash
# 1. 确保应用运行
npm run dev

# 2. 新开一个终端，运行测试
npm run test:e2e
```

观察浏览器自动执行操作，享受自动化测试的魅力！🚀
