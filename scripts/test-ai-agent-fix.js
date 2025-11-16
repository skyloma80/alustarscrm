#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

async function testAIAgentFix() {
  console.log('🧪 测试AI Agent修复...');
  
  try {
    // 模拟AI Agent调用
    console.log('\n🤖 模拟AI Agent调用...');
    
    const { AIAgentServerService } = await import('../lib/services/ai-agent-service-server.js');
    
    // 测试获取Agent配置
    console.log('📋 测试获取Agent配置...');
    const agentConfig = await AIAgentServerService.getAgentConfig('document_product_extractor');
    
    if (!agentConfig) {
      throw new Error('无法获取Agent配置');
    }
    
    console.log('✅ Agent配置获取成功:', agentConfig.display_name);
    
    // 测试获取活跃提示词
    console.log('💬 测试获取活跃提示词...');
    const promptConfig = await AIAgentServerService.getActivePrompt(agentConfig.id);
    
    if (!promptConfig) {
      throw new Error('无法获取活跃提示词');
    }
    
    console.log('✅ 活跃提示词获取成功');
    console.log(`   - 系统提示词长度: ${promptConfig.system_prompt.length} 字符`);
    console.log(`   - 用户提示词长度: ${promptConfig.user_prompt_template.length} 字符`);
    console.log(`   - 版本: ${promptConfig.version}`);
    
    console.log('\n🎉 AI Agent修复验证成功！');
    console.log('💡 现在可以重新测试产品提取功能了');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error('详细错误:', error);
  }
}

testAIAgentFix();
