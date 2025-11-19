# 智能报价系统 - E2E自动化测试指南

## 🎯 概述

本系统使用 **Puppeteer** 实现端到端（E2E）自动化测试，可以在真实的浏览器环境中自动测试以下功能：

1. ✅ **混合采购功能** - AI智能分析和一键应用推荐
2. ✅ **报价草稿自动保存** - 自动保存和数据恢复
3. ✅ **成本数据同步** - 验证触发器自动同步
4. ✅ **用户登录** - 验证身份认证流程

---

## 📦 技术栈

- **Puppeteer v24.30.0** - Chrome 自动化控制
- **Node.js** - 测试脚本运行环境
- **Chrome/Chromium** - 浏览器环境

---

## 🚀 快速开始

### 方法1: 使用 npm 脚本（推荐）

```bash
# 1. 确保开发服务器运行
npm run dev

# 2. 新开终端，运行测试（可视化模式）
npm run test:e2e

# 或无头模式（后台运行）
npm run test:e2e:headless
```

### 方法2: 使用批处理脚本

```bash
# Windows
scripts\run-e2e-tests.bat
```

### 方法3: 直接运行测试文件

```bash
node tests/e2e/quotation-system.test.js
```

---

## 📋 测试场景详解

### 场景1: 用户登录测试

**测试步骤**:
1. 访问 `/login` 页面
2. 输入测试用户凭证
3. 点击登录按钮
4. 验证跳转到首页

**验证点**:
- ✅ 登录表单正确渲染
- ✅ 凭证输入成功
- ✅ 登录后正确跳转

---

### 场景2: AI智能分析测试

**测试步骤**:
1. 访问 RFQ 列表
2. 选择一个有多个供应商报价的 RFQ
3. 进入比价分析页面
4. 点击"AI智能分析"按钮
5. 等待分析完成

**验证点**:
- ✅ AI分析按钮可点击
- ✅ 分析结果正确显示
- ✅ 显示"AI 智能采购建议"
- ✅ 显示产品级推荐
- ✅ 显示成本分析

**预期结果**:
```
AI 智能采购建议
├── 产品级推荐
│   ├── 产品A → 供应商X ($480)
│   └── 产品B → 供应商Y ($780)
├── 成本分析
│   ├── 推荐方案总价: $1,260
│   ├── 单一供应商最低价: $1,300
│   └── 节省金额: $40 (3.08%)
└── 风险评估
```

---

### 场景3: 一键应用AI推荐测试

**测试步骤**:
1. 在AI分析结果页面
2. 点击"一键应用AI推荐方案（混合采购）"按钮
3. 等待保存完成

**验证点**:
- ✅ 应用按钮可点击
- ✅ 显示加载状态
- ✅ 显示成功提示消息
- ✅ 提示包含"成功保存X个产品的供应商选择"

**数据验证**（可选，需数据库访问）:
```sql
-- 验证 rfq_product_selections 表
SELECT * FROM rfq_product_selections 
WHERE rfq_id = 'xxx';

-- 验证 products_projects 表成本同步
SELECT 
  product_id,
  selected_supplier_id,
  estimated_cost,
  cost_source
FROM products_projects 
WHERE project_id = 'xxx';
```

---

### 场景4: 报价草稿自动保存测试

**测试步骤**:
1. 访问 `/quotations/new?project_id=xxx`
2. 检查是否加载现有草稿
3. 填写备注内容
4. 等待2秒（触发自动保存）
5. 观察保存状态指示器
6. 刷新页面
7. 验证数据是否恢复

**验证点**:
- ✅ 进入页面显示"草稿已加载"（如果有）
- ✅ 数据变化2秒后自动保存
- ✅ 显示"自动保存中..."
- ✅ 显示"✓ 上次保存: HH:MM:SS"
- ✅ 刷新后数据恢复正确

**自动保存触发条件**:
- ⏰ 定时触发：每30秒
- 📝 变化触发：数据修改后2秒

---

## ⚙️ 配置详解

### 测试配置 (`tests/e2e/config.js`)

```javascript
{
  // 应用配置
  app: {
    baseUrl: 'http://localhost:3000',
    port: 3000,
  },

  // 浏览器配置
  browser: {
    headless: false,        // 无头模式开关
    slowMo: 100,            // 操作延迟(ms)
    timeout: 30000,         // 超时时间(ms)
  },

  // 测试用户
  testUsers: {
    admin: {
      email: 'admin@wedomarex.com',
      password: 'admin123456'
    }
  },

  // 截图配置
  screenshots: {
    path: 'tests/screenshots',
    onError: true,
    fullPage: true,
  }
}
```

### 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `HEADLESS` | 无头模式 | `false` |
| `SLOW_MO` | 操作延迟(ms) | `100` |
| `TEST_TIMEOUT` | 超时时间(ms) | `30000` |
| `TEST_BASE_URL` | 应用地址 | `http://localhost:3000` |
| `TEST_PROJECT_ID` | 测试项目ID | `null` (使用第一个) |
| `TEST_RFQ_ID` | 测试RFQ ID | `null` (使用第一个) |

**使用方法**:
```bash
# Windows CMD
set HEADLESS=true
set SLOW_MO=500
npm run test:e2e

# PowerShell
$env:HEADLESS="true"
$env:SLOW_MO="500"
npm run test:e2e
```

---

## 📸 截图功能

测试会自动保存截图到 `tests/screenshots/` 目录：

### 成功时
- `final-result.png` - 测试完成时的页面

### 失败时
- `error-screenshot.png` - 发生错误时的页面

**查看截图**:
```bash
# Windows
explorer tests\screenshots

# 或直接在项目中打开
```

---

## 🐛 故障排查

### 问题1: "测试失败: 未找到RFQ记录"

**原因**: 数据库中没有 RFQ 测试数据

**解决方法**:

**选项A**: 通过UI创建
1. 访问 `/rfqs/new`
2. 创建新RFQ
3. 添加2个以上供应商
4. 让供应商提交报价

**选项B**: 运行种子数据
```bash
npm run seeds:import
```

**选项C**: 手动插入测试数据
```sql
-- 见 docs/development/QUICK_TEST_CHECKLIST.md
```

---

### 问题2: "登录失败"

**原因**: 测试用户不存在

**解决方法**:
```bash
# 创建管理员用户
npm run user:setup-admin

# 或检查配置文件中的凭证
# tests/e2e/config.js -> testUsers.admin
```

---

### 问题3: "浏览器无法启动"

**原因**: Puppeteer Chrome 未正确安装

**解决方法**:
```bash
# 重新安装
npm install puppeteer --force

# 或指定 Chromium 路径
# 编辑 tests/e2e/quotation-system.test.js
executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
```

---

### 问题4: "操作太快看不清"

**解决方法**:

**临时**: 增加延迟
```bash
set SLOW_MO=1000
npm run test:e2e
```

**永久**: 修改配置
```javascript
// tests/e2e/config.js
browser: {
  slowMo: 1000  // 每步延迟1秒
}
```

---

### 问题5: "超时错误"

**原因**: 网络慢或页面加载慢

**解决方法**:
```bash
# 增加超时时间
set TEST_TIMEOUT=60000
npm run test:e2e
```

---

## 📊 测试报告示例

```
🚀 开始自动化测试...

📝 测试1: 用户登录
✅ 登录成功

📝 测试2: RFQ比价 - AI智能分析
   找到 3 个RFQ记录
   点击AI智能分析按钮...
   等待AI分析结果...
✅ AI分析成功显示

📝 测试3: 一键应用AI推荐方案
   点击一键应用AI推荐按钮...
✅ AI推荐应用成功

📝 测试4: 报价草稿自动保存功能
   使用项目ID: proj_123
   ✓ 检测到草稿加载提示
   ✓ 填写备注
   等待自动保存触发（2秒）...
✅ 自动保存功能正常工作

   刷新页面测试草稿恢复...
✅ 草稿数据恢复成功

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

### 1. 自定义测试场景

编辑 `tests/e2e/quotation-system.test.js`:

```javascript
// 添加新测试
console.log('📝 测试5: 我的自定义测试');

// 访问页面
await page.goto(`${config.baseUrl}/my-page`);

// 等待元素
await page.waitForSelector('.my-element');

// 点击按钮
await page.click('button.my-button');

// 验证文本
const found = await waitForText(page, '期望的文本');
if (found) {
  console.log('✅ 测试通过');
  testsPassed++;
}
```

### 2. 使用特定测试数据

```javascript
// tests/e2e/config.js
testData: {
  projectId: 'proj_123456',
  rfqId: 'rfq_789012',
}

// 在测试中使用
const { testData } = require('./config');
await page.goto(`${config.baseUrl}/projects/${testData.projectId}`);
```

### 3. 添加断言

```javascript
const assert = require('assert');

// 验证元素存在
const element = await page.$('.my-element');
assert(element !== null, '元素应该存在');

// 验证文本内容
const text = await page.$eval('.my-element', el => el.textContent);
assert(text.includes('期望文本'), '文本应包含期望内容');
```

### 4. 处理异步操作

```javascript
// 等待网络请求完成
await page.waitForResponse(response => 
  response.url().includes('/api/') && response.status() === 200
);

// 等待导航
await Promise.all([
  page.waitForNavigation(),
  page.click('a.nav-link')
]);
```

---

## 🎯 最佳实践

### 1. 测试前准备
- ✅ 确保数据库有测试数据
- ✅ 确保开发服务器运行
- ✅ 首次使用可视化模式观察

### 2. 编写测试
- ✅ 每个测试独立运行
- ✅ 使用有意义的测试名称
- ✅ 添加清晰的日志输出
- ✅ 处理异步操作正确

### 3. 调试技巧
- ✅ 使用 `page.screenshot()` 保存截图
- ✅ 监听 `console` 和 `pageerror` 事件
- ✅ 增加 `slowMo` 观察操作
- ✅ 使用 `page.pause()` 暂停调试（需 DevTools）

### 4. CI/CD 集成
- ✅ 使用无头模式
- ✅ 设置合理的超时
- ✅ 保存测试报告和截图
- ✅ 失败时发送通知

---

## 📞 技术支持

### 相关文档
- 📖 [Puppeteer 官方文档](https://pptr.dev/)
- 📖 [测试清单](./QUICK_TEST_CHECKLIST.md)
- 📖 [实施完成总结](./IMPLEMENTATION_COMPLETE_SUMMARY.md)

### 常见资源
- 🔍 [Puppeteer API](https://pptr.dev/api)
- 🔍 [测试示例](https://github.com/puppeteer/puppeteer/tree/main/examples)
- 🔍 [Puppeteer 最佳实践](https://pptr.dev/guides/best-practices)

---

## 🎉 开始测试

准备好了吗？运行你的第一个自动化测试：

```bash
# 1. 启动开发服务器
npm run dev

# 2. 新开终端，运行测试
npm run test:e2e
```

观察 Chrome 浏览器自动完成所有操作，享受自动化测试的魅力！🚀

---

**祝测试顺利！** 如有问题，请参考上方的故障排查部分或查阅 Puppeteer 文档。
