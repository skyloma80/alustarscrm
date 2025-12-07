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
      // 全局 Agent 提示词通过单独的逻辑读取
      rfq_analysis_prompt: config.rfq_analysis_prompt,
    } as any;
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
 * 直接使用全局配置（已简化，不再支持 RFQ 实例级别配置）
 * 
 * 如果返回的 prompt 为 undefined，API 会提示用户去设置页面配置提示词
 */
export async function getRFQAgentConfig(rfqId: string): Promise<AIConfig & { 
  prompt?: string;
}> {
  const globalConfig = await getAIConfig();
  
  // 尝试从全局配置中读取提示词
  const globalPrompt = (globalConfig as any).rfq_analysis_prompt;
  
  if (globalPrompt) {
    console.log('✅ 使用数据库配置的 AI 分析提示词');
    return {
      ...globalConfig,
      prompt: globalPrompt,
    };
  }
  
  console.log('⚠️ 未配置 AI 分析提示词，将提示用户前往设置');
  return {
    ...globalConfig,
    prompt: undefined,
  };
}
