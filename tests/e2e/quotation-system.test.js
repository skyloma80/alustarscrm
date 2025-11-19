/**
 * 智能报价系统 - 端到端自动化测试
 * 使用 Puppeteer 进行浏览器自动化测试
 */

const puppeteer = require('puppeteer');

// 测试配置
const config = {
  baseUrl: 'http://localhost:3000',
  headless: false, // 设为 false 可以看到浏览器操作
  slowMo: 100, // 每个操作延迟100ms，便于观察
  timeout: 30000, // 30秒超时
  // 测试数据
  testUser: {
    email: 'admin@wedomarex.com',
    password: 'admin123456'
  }
};

// 工具函数
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const waitForText = async (page, text, timeout = 10000) => {
  try {
    await page.waitForFunction(
      (searchText) => document.body.innerText.includes(searchText),
      { timeout },
      text
    );
    return true;
  } catch (error) {
    console.error(`❌ 未找到文本: "${text}"`);
    return false;
  }
};

const clickButton = async (page, buttonText) => {
  const button = await page.evaluateHandle((text) => {
    const buttons = Array.from(document.querySelectorAll('button'));
    return buttons.find(btn => btn.textContent.includes(text));
  }, buttonText);
  
  if (button) {
    await button.click();
    return true;
  }
  return false;
};

// 测试主函数
async function runTests() {
  console.log('🚀 开始自动化测试...\n');
  
  const browser = await puppeteer.launch({
    headless: config.headless,
    slowMo: config.slowMo,
    args: ['--start-maximized'],
    defaultViewport: null
  });

  const page = await browser.newPage();
  
  // 设置更长的导航超时
  page.setDefaultTimeout(config.timeout);
  page.setDefaultNavigationTimeout(config.timeout);

  // 监听控制台输出
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log('⚠️ 浏览器错误:', msg.text());
    }
  });

  // 监听页面错误
  page.on('pageerror', error => {
    console.log('❌ 页面错误:', error.message);
  });

  let testsPassed = 0;
  let testsFailed = 0;

  try {
    // ==========================================
    // 测试1: 登录
    // ==========================================
    console.log('📝 测试1: 用户登录');
    await page.goto(`${config.baseUrl}/login`);
    
    // 等待登录表单加载
    await page.waitForSelector('input[type="email"]', { timeout: 10000 });
    
    // 输入登录信息
    await page.type('input[type="email"]', config.testUser.email);
    await page.type('input[type="password"]', config.testUser.password);
    
    // 点击登录按钮
    await page.click('button[type="submit"]');
    
    // 等待跳转到首页
    await page.waitForNavigation({ waitUntil: 'networkidle0' });
    
    const loginSuccess = page.url().includes('/dashboard') || page.url() === config.baseUrl + '/';
    if (loginSuccess) {
      console.log('✅ 登录成功\n');
      testsPassed++;
    } else {
      console.log('❌ 登录失败\n');
      testsFailed++;
    }

    // ==========================================
    // 测试2: 混合采购 - AI智能分析
    // ==========================================
    console.log('📝 测试2: RFQ比价 - AI智能分析');
    
    // 导航到RFQ列表
    await page.goto(`${config.baseUrl}/rfqs`);
    await delay(2000);
    
    // 查找第一个RFQ（假设已有测试数据）
    const rfqLinks = await page.$$('a[href*="/rfqs/"]');
    if (rfqLinks.length > 0) {
      console.log(`   找到 ${rfqLinks.length} 个RFQ记录`);
      
      // 点击第一个RFQ
      await rfqLinks[0].click();
      await page.waitForNavigation({ waitUntil: 'networkidle0' });
      
      // 查找并点击"比价分析"或"Comparison"按钮
      const comparisonFound = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll('a, button'));
        const comparisonLink = links.find(el => 
          el.textContent.includes('比价') || 
          el.textContent.includes('Comparison') ||
          el.href?.includes('/comparison')
        );
        if (comparisonLink) {
          comparisonLink.click();
          return true;
        }
        return false;
      });

      if (comparisonFound) {
        await page.waitForNavigation({ waitUntil: 'networkidle0' });
        await delay(2000);
        
        // 查找并点击"AI智能分析"按钮
        const aiAnalysisButton = await page.evaluateHandle(() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          return buttons.find(btn => 
            btn.textContent.includes('AI') && 
            (btn.textContent.includes('分析') || btn.textContent.includes('智能'))
          );
        });

        if (aiAnalysisButton) {
          console.log('   点击AI智能分析按钮...');
          await aiAnalysisButton.click();
          
          // 等待AI分析完成
          console.log('   等待AI分析结果...');
          await delay(5000); // AI分析通常需要几秒
          
          // 检查是否显示分析结果
          const analysisVisible = await waitForText(page, 'AI 智能采购建议', 15000);
          
          if (analysisVisible) {
            console.log('✅ AI分析成功显示\n');
            testsPassed++;
            
            // ==========================================
            // 测试3: 一键应用AI推荐
            // ==========================================
            console.log('📝 测试3: 一键应用AI推荐方案');
            
            // 等待页面稳定
            await delay(2000);
            
            // 查找"一键应用"按钮
            const applyButton = await page.evaluateHandle(() => {
              const buttons = Array.from(document.querySelectorAll('button'));
              return buttons.find(btn => 
                btn.textContent.includes('一键应用') || 
                btn.textContent.includes('应用AI推荐')
              );
            });

            if (applyButton) {
              console.log('   点击一键应用AI推荐按钮...');
              await applyButton.click();
              
              // 等待保存成功提示
              await delay(3000);
              
              // 检查成功提示
              const successMessage = await waitForText(page, '成功', 5000);
              
              if (successMessage) {
                console.log('✅ AI推荐应用成功\n');
                testsPassed++;
              } else {
                console.log('❌ 未看到成功提示\n');
                testsFailed++;
              }
            } else {
              console.log('⚠️ 未找到"一键应用"按钮（可能需要先AI分析）\n');
              testsFailed++;
            }
          } else {
            console.log('❌ AI分析结果未显示\n');
            testsFailed++;
          }
        } else {
          console.log('⚠️ 未找到AI分析按钮（可能RFQ没有足够的报价数据）\n');
          testsFailed++;
        }
      } else {
        console.log('⚠️ 未找到比价分析入口\n');
        testsFailed++;
      }
    } else {
      console.log('⚠️ 未找到RFQ记录，跳过RFQ相关测试\n');
      testsFailed++;
    }

    // ==========================================
    // 测试4: 报价草稿自动保存
    // ==========================================
    console.log('📝 测试4: 报价草稿自动保存功能');
    
    // 导航到项目列表
    await page.goto(`${config.baseUrl}/projects`);
    await delay(2000);
    
    // 查找第一个项目
    const projectLinks = await page.$$('a[href*="/projects/"]');
    if (projectLinks.length > 0) {
      const firstProjectHref = await page.evaluate(el => el.href, projectLinks[0]);
      const projectId = firstProjectHref.split('/').pop();
      
      console.log(`   使用项目ID: ${projectId}`);
      
      // 导航到新建报价页面
      await page.goto(`${config.baseUrl}/quotations/new?project_id=${projectId}`);
      await delay(3000);
      
      // 检查是否加载了草稿
      const draftLoaded = await page.evaluate(() => {
        return document.body.innerText.includes('草稿已加载') || 
               document.body.innerText.includes('上次保存');
      });
      
      if (draftLoaded) {
        console.log('   ✓ 检测到草稿加载提示');
      }
      
      // 添加一个产品（模拟）
      console.log('   模拟添加产品...');
      const addProductButton = await page.evaluateHandle(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        return buttons.find(btn => 
          btn.textContent.includes('Add Product') || 
          btn.textContent.includes('添加产品')
        );
      });
      
      if (addProductButton) {
        // 这里只是示例，实际需要处理产品选择对话框
        console.log('   找到添加产品按钮');
      }
      
      // 填写备注
      const notesTextarea = await page.$('textarea#notes');
      if (notesTextarea) {
        await notesTextarea.type('自动化测试备注 - ' + new Date().toLocaleString());
        console.log('   ✓ 填写备注');
      }
      
      // 等待自动保存（2秒触发）
      console.log('   等待自动保存触发（2秒）...');
      await delay(3000);
      
      // 检查保存状态指示器
      const saveIndicator = await page.evaluate(() => {
        const text = document.body.innerText;
        return text.includes('上次保存') || 
               text.includes('自动保存中') ||
               text.includes('Last saved');
      });
      
      if (saveIndicator) {
        console.log('✅ 自动保存功能正常工作\n');
        testsPassed++;
      } else {
        console.log('⚠️ 未检测到保存状态指示器\n');
        testsFailed++;
      }
      
      // 刷新页面测试草稿恢复
      console.log('   刷新页面测试草稿恢复...');
      await page.reload({ waitUntil: 'networkidle0' });
      await delay(3000);
      
      // 检查数据是否恢复
      const notesValue = await page.$eval('textarea#notes', el => el.value);
      if (notesValue && notesValue.includes('自动化测试备注')) {
        console.log('✅ 草稿数据恢复成功\n');
        testsPassed++;
      } else {
        console.log('⚠️ 草稿数据未恢复\n');
        testsFailed++;
      }
      
    } else {
      console.log('⚠️ 未找到项目记录，跳过报价测试\n');
      testsFailed++;
    }

    // ==========================================
    // 测试总结
    // ==========================================
    console.log('\n' + '='.repeat(50));
    console.log('📊 测试结果总结');
    console.log('='.repeat(50));
    console.log(`✅ 通过: ${testsPassed} 个测试`);
    console.log(`❌ 失败: ${testsFailed} 个测试`);
    console.log(`📈 成功率: ${((testsPassed / (testsPassed + testsFailed)) * 100).toFixed(1)}%`);
    console.log('='.repeat(50) + '\n');

    // 截图保存测试结果
    await page.screenshot({ 
      path: 'tests/screenshots/final-result.png',
      fullPage: true 
    });
    console.log('📸 已保存最终截图: tests/screenshots/final-result.png\n');

  } catch (error) {
    console.error('\n❌ 测试执行出错:', error.message);
    console.error(error.stack);
    
    // 保存错误截图
    await page.screenshot({ 
      path: 'tests/screenshots/error-screenshot.png',
      fullPage: true 
    });
    console.log('📸 已保存错误截图: tests/screenshots/error-screenshot.png\n');
  } finally {
    await browser.close();
    console.log('🏁 测试完成，浏览器已关闭');
  }

  // 返回退出码
  process.exit(testsFailed > 0 ? 1 : 0);
}

// 运行测试
runTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
