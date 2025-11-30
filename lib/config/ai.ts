import { createClient } from '@/lib/supabase/server';

export interface AIConfig {
  api_key: string;
  base_url: string;
  model: string;
  temperature: number;
  max_tokens: number;
}

/**
 * 获取 AI 服务配置
 * 从 app_config 表读取全局配置
 */
export async function getAIConfig(): Promise<AIConfig> {
  const supabase = await createClient();
  
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('config_value')
      .eq('config_key', 'ai_service_config')
      .single();

    if (error || !data?.config_value) {
      throw new Error('AI 服务未配置，请在系统设置中配置 AI 服务');
    }

    const config = data.config_value;
    return {
      api_key: config.api_key || '',
      base_url: config.api_base_url || 'https://api.deepseek.com/v1',
      model: config.default_model || 'deepseek-chat',
      temperature: config.default_temperature ?? 0.3,
      max_tokens: config.default_max_tokens || 4000,
    };
  } catch (error) {
    console.error('获取 AI 配置失败:', error);
    throw error;
  }
}

/**
 * 检查 AI 服务是否可用
 */
export async function isAIServiceAvailable(): Promise<boolean> {
  try {
    const config = await getAIConfig();
    return !!config.api_key && config.api_key.length > 0;
  } catch (error) {
    return false;
  }
}

/**
 * 获取 RFQ 的 Agent 配置
 * 优先使用 RFQ 自己的配置，如果没有则使用全局配置
 */
export async function getRFQAgentConfig(rfqId: string): Promise<AIConfig & { 
  prompt?: string;
}> {
  const supabase = await createClient();
  
  // 1. 尝试获取 RFQ 特定的配置
  const { data: rfq } = await supabase
    .from('rfqs')
    .select('agent_config')
    .eq('id', rfqId)
    .single();
  
  const rfqConfig = rfq?.agent_config;
  
  // 如果 RFQ 有启用的配置，使用 RFQ 配置
  if (rfqConfig?.enabled && rfqConfig?.prompt) {
    console.log('✅ 使用 RFQ 特定配置');
    
    // 合并全局配置和 RFQ 配置
    const globalConfig = await getAIConfig();
    return {
      api_key: globalConfig.api_key,  // API Key 始终使用全局配置
      base_url: globalConfig.base_url,  // Base URL 始终使用全局配置
      model: rfqConfig.model || globalConfig.model,
      temperature: rfqConfig.temperature ?? globalConfig.temperature,
      max_tokens: rfqConfig.max_tokens || globalConfig.max_tokens,
      prompt: rfqConfig.prompt,  // 使用 RFQ 自定义提示词
    };
  }
  
  // 2. 使用全局配置
  console.log('✅ 使用全局 AI 配置（无自定义提示词）');
  const globalConfig = await getAIConfig();
  
  return {
    ...globalConfig,
    prompt: undefined,  // 全局配置不包含提示词
  };
}
