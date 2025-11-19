/**
 * E2E测试配置文件
 */

module.exports = {
  // 应用配置
  app: {
    baseUrl: process.env.TEST_BASE_URL || 'http://localhost:3000',
    port: process.env.TEST_PORT || 3000,
  },

  // 浏览器配置
  browser: {
    headless: process.env.HEADLESS === 'true',
    slowMo: parseInt(process.env.SLOW_MO || '100'),
    timeout: parseInt(process.env.TEST_TIMEOUT || '30000'),
    args: [
      '--start-maximized',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  },

  // 测试用户
  testUsers: {
    admin: {
      email: 'admin@wedomarex.com',
      password: 'admin123456',
      role: 'admin'
    },
    testUser: {
      email: 'test@wedomarex.com',
      password: 'test123456',
      role: 'user'
    }
  },

  // 测试数据
  testData: {
    // 可以在这里配置测试用的项目ID、客户ID等
    // 如果为空，测试会尝试使用系统中的第一条记录
    projectId: process.env.TEST_PROJECT_ID || null,
    rfqId: process.env.TEST_RFQ_ID || null,
  },

  // 截图配置
  screenshots: {
    path: 'tests/screenshots',
    onError: true,
    onSuccess: false,
    fullPage: true,
  },

  // 重试配置
  retry: {
    enabled: true,
    maxAttempts: 3,
    delayMs: 1000,
  },
};
